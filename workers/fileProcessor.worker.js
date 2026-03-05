const { parentPort, workerData } = require('worker_threads');
const mongoose = require('mongoose');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

require('../models/Agent');
require('../models/User');
require('../models/Account');
require('../models/LOB');
require('../models/Carrier');
require('../models/Policy');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/InsuredMine';

const processFile = async () => {
  try {
    await mongoose.connect(MONGO_URI);

    const Agent = mongoose.model('Agent');
    const User = mongoose.model('User');
    const Account = mongoose.model('Account');
    const LOB = mongoose.model('LOB');
    const Carrier = mongoose.model('Carrier');
    const Policy = mongoose.model('Policy');

    const { filePath, fileType } = workerData;
    let rows = [];

    if (fileType === 'xlsx' || filePath.endsWith('.xlsx')) {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
    } else {
      const { parse } = require('csv-parse/sync');
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      rows = parse(fileContent, { columns: true, skip_empty_lines: true, trim: true });
    }

    const normalizeKey = (obj) => {
      const normalized = {};
      for (const key of Object.keys(obj)) {
        const newKey = key.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        normalized[newKey] = obj[key];
      }
      return normalized;
    };

    let processed = 0;
    let errors = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const row = normalizeKey(rows[i]);
        const firstname = row.first_name || row.firstname || row.firstname_ || '';
        const dob = row.dob || row.date_of_birth || '';
        const address = row.address || '';
        const phonenumber = row.phone_number || row.phonenumber || row.phone || '';
        const state = row.state || '';
        const zipcode = row.zip_code || row.zipcode || row.zip || '';
        const email = row.email || '';
        const gender = row.gender || '';
        const usertype = row.user_type || row.usertype || row.account_type || row.usertype_ || '';
        const accountname = row.account_name || row.accountname || '';
        const categoryname = row.category_name || row.categoryname || row.lob || '';
        const companyname = row.company_name || row.companyname || row.carrier || '';
        const policynumber = row.policy_number || row.policynumber || row.policy_number_ || '';
        const policystartdate = row.policy_start_date || row.policystartdate || row.policy_start_date_ || '';
        const policyenddate = row.policy_end_date || row.policyenddate || row.policy_end_date_ || '';
        const agentname = row.agent_name || row.agentname || row.agent || row.agent_name_ || '';

        if (!email || !firstname) {
          errors.push({ row: i + 2, message: 'Missing required fields: email or first_name' });
          continue;
        }

        let agentId = null;
        if (agentname) {
          let agent = await Agent.findOne({ agentName: agentname });
          if (!agent) {
            agent = await Agent.create({ agentName: agentname });
          }
          agentId = agent._id;
        }

        let userId = null;
        let user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
          const dobDate = dob ? new Date(dob) : new Date();
          if (isNaN(dobDate.getTime())) dobDate.setTime(new Date().getTime());
          user = await User.create({
            firstName: firstname,
            dob: dobDate,
            address: address || '',
            phoneNumber: String(phonenumber || ''),
            state: state || '',
            zipCode: String(zipcode || ''),
            email: email.toLowerCase(),
            gender: gender || '',
            userType: usertype || 'N/A'
          });
        }
        userId = user._id;

        let accountId = null;
        if (accountname) {
          let account = await Account.findOne({ accountName: accountname });
          if (!account) {
            account = await Account.create({ accountName: accountname });
          }
          accountId = account._id;
        }

        let lobId = null;
        if (categoryname) {
          let lob = await LOB.findOne({ categoryName: categoryname });
          if (!lob) {
            lob = await LOB.create({ categoryName: categoryname });
          }
          lobId = lob._id;
        }

        let carrierId = null;
        if (companyname) {
          let carrier = await Carrier.findOne({ companyName: companyname });
          if (!carrier) {
            carrier = await Carrier.create({ companyName: companyname });
          }
          carrierId = carrier._id;
        }

        if (policynumber && lobId && carrierId && userId) {
          const startDate = policystartdate ? new Date(policystartdate) : new Date();
          const endDate = policyenddate ? new Date(policyenddate) : new Date();
          await Policy.findOneAndUpdate(
            { policyNumber: policynumber },
            {
              policyNumber: policynumber,
              policyStartDate: isNaN(startDate.getTime()) ? new Date() : startDate,
              policyEndDate: isNaN(endDate.getTime()) ? new Date() : endDate,
              policyCategoryId: lobId,
              companyId: carrierId,
              userId: userId
            },
            { upsert: true, new: true }
          );
          processed++;
        }
      } catch (err) {
        errors.push({ row: i + 2, message: err.message });
      }
    }

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await mongoose.disconnect();
    parentPort.postMessage({
      success: true,
      processed,
      total: rows.length,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    parentPort.postMessage({
      success: false,
      error: error.message
    });
  }
};

processFile();
