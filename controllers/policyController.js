const Policy = require('../models/Policy');
const User = require('../models/User');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');

const searchByUsername = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || typeof username !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Username (first name) is required as query parameter'
      });
    }

    const users = await User.find({
      firstName: { $regex: username.trim(), $options: 'i' }
    }).select('_id firstName email');

    if (!users.length) {
      return res.json({
        success: true,
        data: [],
        message: 'No users or policies found for the given username'
      });
    }

    const userIds = users.map(u => u._id);
    const policies = await Policy.find({ userId: { $in: userIds } })
      .populate('userId', 'firstName email dob address phoneNumber state zipCode gender userType')
      .populate('policyCategoryId', 'categoryName')
      .populate('companyId', 'companyName');

    res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error searching policies',
      error: error.message
    });
  }
};

const getAggregatedByUser = async (req, res) => {
  try {
    const aggregated = await Policy.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $lookup: {
          from: 'lobs',
          localField: 'policyCategoryId',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'carriers',
          localField: 'companyId',
          foreignField: '_id',
          as: 'carrier'
        }
      },
      { $unwind: { path: '$carrier', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$userId',
          user: { $first: '$user' },
          policies: {
            $push: {
              policyNumber: '$policyNumber',
              policyStartDate: '$policyStartDate',
              policyEndDate: '$policyEndDate',
              category: '$category.categoryName',
              carrier: '$carrier.companyName'
            }
          },
          policyCount: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 1,
          user: {
            firstName: 1,
            email: 1,
            dob: 1,
            address: 1,
            phoneNumber: 1,
            state: 1,
            zipCode: 1,
            gender: 1,
            userType: 1
          },
          policies: 1,
          policyCount: 1
        }
      }
    ]);

    res.json({
      success: true,
      data: aggregated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error aggregating policies',
      error: error.message
    });
  }
};

module.exports = {
  searchByUsername,
  getAggregatedByUser
};
