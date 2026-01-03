const validators = {
  email: (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  },

  phone: (phone) => {
    const regex = /^[6-9]\d{9}$/;
    return regex.test(phone);
  },

  rollNo: (rollNo) => {
    const regex = /^[A-Z]{2}\d{4}\d{3}$/;
    return regex.test(rollNo);
  },

  password: (password) => {
    return password.length >= 8 && 
           /[A-Z]/.test(password) && 
           /[a-z]/.test(password) && 
           /[0-9]/.test(password);
  },

  date: (date) => {
    return !isNaN(Date.parse(date));
  },

  percentage: (value) => {
    return value >= 0 && value <= 100;
  }
};

const sanitize = {
  string: (str) => {
    if (typeof str !== 'string') return '';
    return str.trim().replace(/[<>]/g, '');
  },

  number: (num) => {
    const parsed = parseFloat(num);
    return isNaN(parsed) ? 0 : parsed;
  },

  boolean: (val) => {
    return Boolean(val);
  }
};

module.exports = { validators, sanitize };