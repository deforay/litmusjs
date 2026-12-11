/*
 * Litmus plugin: switch every old deforayValidator.init() form to inline messages in the
 * Bootstrap 3 / AdminLTE 2 style, with messages translated on the server.
 *
 *   <script src="/assets/js/litmus.legacy.min.js"></script>
 *   <script>window.litmusMessages = <?= json_encode($litmusMessages) ?>;</script>
 *   <script src="/assets/js/litmus.bootstrap3.js"></script>
 */
Litmus.use({
  name: 'bootstrap3',

  // Every deforayValidator.init() on old pages
  legacy: {
    display: 'inline',
    preset: 'bootstrap3',
  },

  // Forms that use new Litmus.Validator(...) directly get the same look.
  defaults: {
    preset: 'bootstrap3',
  },

  // Messages in the user's language, rendered by PHP. For example:
  // $litmusMessages = ['required' => _('This field is required.'), ...];
  messages: window.litmusMessages || {},
});
