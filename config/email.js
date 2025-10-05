const nodemailer = require('nodemailer');


const createTestAccount = async () => {
  const testAccount = await nodemailer.createTestAccount();
  console.log('Test Email Account:', {
    user: testAccount.user,
    pass: testAccount.pass,
    web: 'https://ethereal.email'
  });
  return {
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  };
};


const prodConfig = {
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
};

const getEmailConfig = async () => {
  if (process.env.NODE_ENV === 'production') {
    return prodConfig;
  }
  return await createTestAccount();
};

const createTransporter = async () => {
  const config = await getEmailConfig();
  return nodemailer.createTransport(config);
};

module.exports = { createTransporter };
