const { Worker } = require('worker_threads');
const path = require('path');

const uploadFile = (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded. Please upload an XLSX or CSV file.'
    });
  }

  const filePath = req.file.path;
  const ext = path.extname(req.file.originalname).toLowerCase();
  const fileType = ext === '.xlsx' || ext === '.xls' ? 'xlsx' : 'csv';

  const workerPath = path.join(__dirname, '../workers/fileProcessor.worker.js');
  const worker = new Worker(workerPath, {
    workerData: {
      filePath,
      fileType
    },
    env: process.env
  });

  let responseSent = false;
  const sendResponse = (payload) => {
    if (responseSent) return;
    responseSent = true;
    if (payload.statusCode) {
      res.status(payload.statusCode).json(payload.body);
    } else {
      res.json(payload.body);
    }
  };

  worker.on('message', (result) => {
    if (result.success) {
      sendResponse({
        body: {
          success: true,
          message: 'File processed successfully',
          processed: result.processed,
          total: result.total,
          errors: result.errors
        }
      });
    } else {
      sendResponse({
        statusCode: 500,
        body: {
          success: false,
          message: 'File processing failed',
          error: result.error
        }
      });
    }
  });

  worker.on('error', (error) => {
    sendResponse({
      statusCode: 500,
      body: {
        success: false,
        message: 'Worker error',
        error: error.message
      }
    });
  });

  worker.on('exit', (code) => {
    if (code !== 0 && !responseSent) {
      sendResponse({
        statusCode: 500,
        body: {
          success: false,
          message: 'Worker exited unexpectedly',
          exitCode: code
        }
      });
    }
  });
};

module.exports = {
  uploadFile
};
