/*
 * Litmus plugin: Indian phone numbers, PIN codes, PAN and GSTIN.
 * Includes keypress filters for the .isMobile, .isNumber and .isPincode classes
 * that some old copies of deforayValidation.js added.
 *
 *   <script src="/assets/js/litmus.legacy.min.js"></script>
 *   <script src="/assets/js/litmus.india.js"></script>
 */
Litmus.use({
  name: 'india',

  rules: {
    // Replaces the built-in phone rule, so class="isMobile" uses it too.
    phone: {
      validate: (value) => /^(\+91|0)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, '')),
      message: 'Please enter a 10-digit mobile number.',
    },
    pincode: {
      validate: (value) => /^[1-9]\d{5}$/.test(value.trim()),
      message: 'Please enter a 6-digit PIN code.',
    },
    pan: {
      validate: (value) => /^[A-Z]{5}\d{4}[A-Z]$/.test(value.trim().toUpperCase()),
      message: 'Please enter a valid PAN, like ABCDE1234F.',
    },
    gstin: {
      validate: (value) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value.trim().toUpperCase()),
      message: 'Please enter a valid 15-character GSTIN.',
    },
  },

  // class="isPincode" etc. on existing pages, or data-validate="pincode" on new ones.
  classes: {
    isPincode: 'pincode',
    isPan: 'pan',
    isGstin: 'gstin',
  },

  // Stop impossible characters while typing, as the old keypress handlers did.
  filters: {
    pincode: /^\d{0,6}$/,
  },
  filterClasses: {
    isMobile: 'phone',
    isNumber: 'digits',
    isPincode: 'pincode',
  },
});
