const fs = require('fs');
try {
  if (fs.existsSync('fix-icon.js')) {
    fs.unlinkSync('fix-icon.js');
    console.log('fix-icon.js successfully deleted.');
  }
} catch (e) {
  console.error('Error deleting file:', e);
}
