/*
 * Litmus plugin: mail-server settings, and errors shown in a Bootstrap alert at the top
 * of the page instead of alert().
 *
 *   <script src="/assets/js/litmus.legacy.min.js"></script>
 *   <script src="/assets/js/litmus.mail-server.js"></script>
 */
Litmus.use({
  name: 'mail-server',

  rules: {
    hostname: {
      validate: (value) => /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(value.trim()),
      message: 'Enter a host name, like smtp.example.org.',
    },
  },

  // isValidPort and isValidSSL are built in. This plugin adds the host name.
  classes: {
    isHostname: 'hostname',
  },

  filters: {
    hostname: /^[a-z0-9.-]*$/i,
  },
  filterClasses: {
    isHostname: 'hostname',
    isValidPort: 'digits',
  },

  setup() {
    // Old pages call deforayValidator.init(). This shows the first error in a dismissible
    // Bootstrap alert at the top of the content area, in place of a browser alert().
    deforayValidator.printError = (message) => {
      const box = document.createElement('div');
      box.className = 'alert alert-danger alert-dismissible';
      box.setAttribute('role', 'alert');
      box.innerHTML = '<button type="button" class="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button>';
      box.append(document.createTextNode(message));
      document.getElementById('lt-alerts')?.remove();
      box.id = 'lt-alerts';
      document.querySelector('.content-wrapper, main, body').prepend(box);
      box.scrollIntoView({ block: 'nearest' });
      return false;
    };
  },
});
