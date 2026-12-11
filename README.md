# @deforay/litmus

Form validation declared in your markup. It has no dependencies, styles with CSS variables, and is backward compatible with the `deforayValidation.js` copied across Deforay projects.

- Errors appear next to each field, in a summary, in the browser's own bubble, in an `alert()`, or in your own UI; or nowhere, with only a red border
- Shows every error at once, and re-checks fields as the user fixes them
- Rules can be async, for example a uniqueness check on the server
- Extend it without editing it: one `Litmus.use()` call adds a project's rules, class names, input filters and translations
- Accessible: sets `aria-invalid` and `aria-describedby`, moves focus to the first error, respects reduced motion
- Highlights the visible widget for select2, chosen and tom-select
- Styled with CSS variables, with presets for Bootstrap 3, 4 and 5
- About 10 KB minified and gzipped

Try it: [live demo](https://deforay.github.io/litmusjs/demo/). The same page is at `demo/index.html`.

## Install

### Production apps: copy the file

For apps that run on intranets or unreliable connections, copy the file into the project and serve it yourself. Validation then works offline, and the version changes only when you choose.

```sh
curl -L -o public/assets/js/litmus.legacy.min.js \
  https://github.com/deforay/litmusjs/raw/v1.3.0/dist/litmus.legacy.min.js
```

```html
<script src="/assets/js/litmus.legacy.min.js"></script>
```

To upgrade, download the new tag, read its release notes, and test the project's main forms.

### Demos, prototypes and other sites: jsDelivr

```html
<!-- New API: window.Litmus -->
<script src="https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.3.0/dist/litmus.min.js"
        integrity="sha384-GamSAzjpWfF6oVF/tjtXlLWIdFeB4BhN81wfavFVS9pE1HJ2LC3vufwJQUvlN8vE"
        crossorigin="anonymous"></script>

<!-- New API plus deforayValidator.init() and the old helpers -->
<script src="https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.3.0/dist/litmus.legacy.min.js"
        integrity="sha384-4ugMZuDPxG77/dNVhJ7pZcrv0HjRUAvn17zBzJBZ+3eBPJ02zhQbFg4VxuKS3WrT"
        crossorigin="anonymous"></script>
```

```js
// ES module
import { Validator } from 'https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.3.0/dist/litmus.esm.min.js';
```

Always pin an exact version. A tagged URL never changes, which is what lets the `integrity` hash work. Each release lists its hashes; to compute one yourself:

```sh
openssl dgst -sha384 -binary dist/litmus.min.js | openssl base64 -A
```

## Files

| File | Use it for |
| --- | --- |
| `dist/litmus.legacy.js` | Old projects. Drop-in replacement for `deforayValidation.js`; also includes everything below |
| `dist/litmus.js` | New pages using a `<script>` tag: `window.Litmus` |
| `dist/litmus.esm.js` | Bundlers and `<script type="module">` |
| `dist/litmus.css` | The theme, only if you turn off `injectStyles` |

Each script also has a `.min.js` copy. The theme is injected automatically, so one `<script>` tag is all you need.

## Quick start

```html
<form id="patientForm">
  <label for="name">Patient name</label>
  <input id="name" name="name" data-validate="required|minLength:3">

  <label for="email">Email</label>
  <input id="email" name="email" type="email">

  <label for="age">Age</label>
  <input id="age" name="age" data-validate="required|integer|between:0,120">

  <button>Save</button>
</form>

<script src="/assets/js/litmus.js"></script>
<script>
  new Litmus.Validator('#patientForm');
</script>
```

The form now blocks submission while invalid and shows messages under each field.

## Declaring rules

Use whichever fits; they combine.

```html
<!-- data-validate: rules separated by |, arguments after : -->
<input data-validate="required|email">
<input data-validate="numeric|between:1,10">

<!-- native attributes -->
<input required type="email" minlength="3" maxlength="50">
<input type="number" min="0" max="120">
<input pattern="[A-Z]{3}-\d{4}">

<!-- old classes still work -->
<input class="form-control isRequired isEmail" title="Enter a valid email address">
```

Empty fields pass every rule except `required`, so an optional email field may stay blank.

### Built-in rules

| Rule | Passes when |
| --- | --- |
| `required` | not blank; for checkbox and radio groups, at least one is checked |
| `email` | a valid email address |
| `numeric` | a number: `12`, `-3.5`, `1e3` |
| `integer` | a whole number |
| `digits` | only 0–9 |
| `alpha` | letters and spaces, including accented letters |
| `alphaNum` | letters and digits only |
| `minLength:n` `maxLength:n` `exactLength:n` | character count; for groups and multi-selects, the number selected |
| `min:n` `max:n` `between:a,b` | numeric value |
| `in:a,b,c` | one of the listed values, ignoring case |
| `url` | an `http://` or `https://` address |
| `phone` | 5–15 digits, optional leading `+`, spaces, dashes and brackets allowed |
| `port` | 1–65535 |
| `pattern` | matches the `pattern` or `data-pattern` attribute |
| `match:#other` | equals another field (by selector or name) |
| `match` | equals the other fields with the same name, the old `confirmPassword` pattern |

### Custom rules

```js
const { addRule, toNumber } = Litmus;

addRule('even', (value) => toNumber(value) % 2 === 0, 'Enter an even number.');

// Return a string to choose the message. Return a Promise for async checks.
addRule('uniqueSampleCode', async (value) => {
  const res = await fetch(`/api/sample-exists?code=${encodeURIComponent(value)}`);
  return (await res.json()).exists ? 'This sample code is already registered.' : true;
});
```

```html
<input name="sampleCode" data-validate="required|uniqueSampleCode">
```

A rule receives `(value, args, ctx)`, where `ctx` holds `el`, `group`, `form` and `validator`. Pass `{ validate, message, skipEmpty: false }` instead of a function if the rule must also run on empty fields.

## Extending Litmus

Each project used to edit its own copy of `deforayValidation.js`, adding mail-server checks, keypress filters or PIN codes. That is how one file became 16 versions. With Litmus, the core file is the same everywhere, and a project's additions go in a small plugin file loaded after it:

```html
<script src="/assets/js/litmus.legacy.min.js"></script>
<script src="/assets/js/litmus.myproject.js"></script>
```

```js
// litmus.myproject.js
Litmus.use({
  name: 'myproject',

  // New rules, or replacements for built-in ones
  rules: {
    sampleCode: {
      validate: (value) => /^[A-Z]{3}\d{7}$/.test(value),
      message: 'Sample codes look like ABC1234567.',
    },
  },

  // Class names for old pages: class="isSampleCode", class="isBetween_1_10"
  classes: {
    isSampleCode: 'sampleCode',
    'isBetween_*': 'between',             // the part after the prefix becomes the arguments
    isPincode: 'digits|exactLength:6',    // a class can stand for several rules
  },

  // Characters to block while typing (opt-in: see Input filters)
  filters: { sampleCode: /^[A-Z]{0,3}\d{0,7}$/ },
  filterClasses: { isSampleCode: 'sampleCode' },

  messages: { required: 'Ce champ est obligatoire.' },   // translations
  checks: [(el) => el.dataset.locked && el.value ? 'This field is locked.' : ''],
  presets: { adminlte: { container: '.form-group', classes: { container: 'has-error', invalid: '' } } },
  defaults: { preset: 'adminlte' },      // every new Litmus.Validator
  legacy: { display: 'inline' },         // every deforayValidator.init()

  setup(Litmus) {
    // anything else, for example replace deforayValidator.printError
  },
});
```

Every key is optional. Call `use()` before forms are set up. A plain function works too: `Litmus.use((Litmus) => { Litmus.addRule(...) })`.

The same functions are available one at a time: `addRule`, `addClass`, `addFilter`, `addFilterClass`, `addFieldCheck` and `setMessages`.

Working examples, each tested, are in [`examples/plugins/`](examples/plugins/):

| Plugin | Adds |
| --- | --- |
| [`india.js`](examples/plugins/india.js) | 10-digit mobile numbers, PIN codes, PAN, GSTIN, and keypress filters for `.isMobile`, `.isNumber` and `.isPincode` |
| [`bootstrap3.js`](examples/plugins/bootstrap3.js) | inline Bootstrap 3 / AdminLTE 2 messages for every old form; messages translated by PHP |
| [`mail-server.js`](examples/plugins/mail-server.js) | a host name rule for mail settings; errors in a Bootstrap alert instead of `alert()` |

Copy one as a starting point.

### Rules for one form only

```js
new Litmus.Validator('#shipment', {
  rules: { boxCount: (value) => Number(value) <= 50 || 'A shipment holds at most 50 boxes.' },
});
```

### Input filters

A filter stops characters that can never be valid, as they are typed or pasted. Filters are opt-in, per field:

```html
<input name="pin" data-filter="digits">
```

Built-in filters: `digits`, `integer`, `numeric`, `phone` (a `+` only at the start), `alpha` and `alphaNum`. Add your own with a RegExp or a function. Either one must accept every partial value the user passes through while typing:

```js
Litmus.addFilter('pincode', /^\d{0,6}$/);           // not /^\d{6}$/, or no one could type the first digit
Litmus.addFilterClass('isPincode', 'pincode');       // apply to class="isPincode" on old pages
```

A paste keeps the characters that fit (`PIN: 560-001` becomes `560001`). Deleting is never blocked. Filters only help the user: validation still checks the value.

## Messages

Messages are chosen in this order:

1. `data-msg-<rule>` on the field, for example `data-msg-required="Enter the patient's name"`
2. `data-msg` on the field, used for any rule that fails
3. the `title` attribute, when `useTitle: true`, or always for fields with the `useTitle` class (old behaviour)
4. `options.messages`, then the global messages

Translate globally with `setMessages`. Placeholders: `{0}`, `{1}`, `{args}`, and `{label}` (the field's label text).

```js
Litmus.setMessages({
  required: '{label} est obligatoire.',
  minLength: 'Au moins {0} caractères.',
});
```

Messages are inserted as text, never as HTML.

## Showing errors your way

Checking and showing are separate, so you choose how errors look, or whether they appear at all. The submit is blocked either way.

| You want | Use |
| --- | --- |
| Messages under each field (default) | `display: 'inline'` |
| No messages next to fields, a list at the top instead | `display: 'summary'` |
| Both | `display: ['summary', 'inline']` |
| The browser's own bubble | `display: 'native'` |
| A single `alert()` | `display: 'alert'` |
| Only the red border, no text | `display: 'none'` |
| Text but no red border | `highlight: false` |
| Nothing visible; your code decides | `display: 'none', highlight: false`, then read `v.errors()` |
| Your own UI: toast, modal, sidebar | a function, below |
| Per-field UI: tooltips, popovers | an object with `field()`, below |

### Your own UI

A function in `display` receives every error currently shown, each time anything changes: on submit, as the user fixes fields, after `showErrors()`, and on `reset()`.

```js
new Litmus.Validator('#form', {
  display: (errors, { reason }) => {
    if (reason === 'validate' && errors.length) {
      toast(`${errors.length} field(s) need attention`);
    }
    renderSidebar(errors);   // [{ element, name, rule, message }]
  },
});
```

Mix it with the built-in modes: `display: ['inline', updateErrorCount]`.

### Tooltips and popovers

An object with `field(element, message)` is called for each field as it fails or is fixed. `message` is `null` when the field is fixed.

```js
new Litmus.Validator('#form', {
  display: {
    field(el, message) {
      if (message) tippy(el, { content: message, trigger: 'manual' }).show();
      else el._tippy?.destroy();
    },
  },
});
```

An object can also have `list(errors, ctx)`, which works like the function above.

### In HTML only

Options can be written on the form, so pages need no extra JavaScript. Options passed in JavaScript win.

```html
<form data-lt-display="summary inline" data-lt-highlight="false" data-lt-preset="bootstrap5" data-lt-live="false">
```

| Attribute | Option |
| --- | --- |
| `data-lt-display` | `display`. Separate several values with spaces. |
| `data-lt-highlight` | `highlight` |
| `data-lt-live` | `live` |
| `data-lt-preset` | `preset` |
| `data-lt-summary-position` | `summaryPosition` |
| `data-lt-disable-while-invalid` | `disableWhileInvalid`. Empty means `true`. |
| `data-lt-disable-while-submitting` | `disableWhileSubmitting`. Empty means `true`. Any other text is the label. |

This also works on old pages that use `deforayValidator.init()`. The attribute wins over the legacy `alert()` default, so you can switch one form at a time.

### Summary placement

Added in 1.3.0. Litmus puts the summary in the first of these locations that exists:

| Order | Location | Example |
| --- | --- | --- |
| 1 | The element in the `summaryTarget` option | `summaryTarget: '#errors'` |
| 2 | An element with `data-lt-summary` inside the form | `<div data-lt-summary></div>` |
| 3 | An element with `data-lt-summary` set to the form's id, anywhere on the page | `<div data-lt-summary="userForm"></div>` |
| 4 | The position in the `summaryPosition` option | `summaryPosition: 'bottom'` |

`summaryPosition` takes these values:

| Value | Location |
| --- | --- |
| `'top'` | The first child of the form. This is the default. |
| `'bottom'` | The last child of the form. |
| `'before'` | Directly before the form, outside it. |
| `'after'` | Directly after the form, outside it. |

```html
<form id="userForm" data-lt-display="summary" data-lt-summary-position="bottom">
```

Changing `summaryPosition` with `v.configure()` moves a summary that is already on the page.

### Submit buttons

Added in 1.3.0. Litmus leaves submit buttons alone unless one of these options is on.

| Option | Type | Description | Default |
| --- | --- | --- | --- |
| `disableWhileInvalid` | `boolean` or `'disabled'` | `true`: while the form is invalid, each button gets `aria-disabled="true"` and the `lt-disabled` class. The button stays clickable, and a click shows the errors. `'disabled'`: each button gets the `disabled` attribute instead. | `false` |
| `disableWhileSubmitting` | `boolean` or `string` | Each button gets the `disabled` attribute while async rules run and after a valid submit. A string replaces the button label for that time, for example `'Saving…'`. | `false` |
| `submitButtons` | `string`, `Element` or `Element[]` | The buttons that both options manage. | The form's submit buttons, buttons outside the form with `form="<form id>"`, and elements with `data-lt-submit` |

```js
new Litmus.Validator('#form', { disableWhileInvalid: true, disableWhileSubmitting: 'Saving…' });
```

```html
<form id="form" data-lt-disable-while-invalid data-lt-disable-while-submitting="Saving…">
```

`disableWhileInvalid` checks the form silently after each change. It shows no message until the user submits or leaves a field. Async rules do not run in this silent check.

`disableWhileSubmitting` enables the buttons again when any of these happens:

- The submit turns out to be invalid.
- An `onValid` function returns a promise, and the promise settles.
- An `onValid` function returns anything other than a promise. The buttons enable on the next tick.
- The browser restores the page from its back-forward cache.
- Code calls `v.enableSubmit()`, or `deforayValidator.enableSubmit()` on old pages.

Litmus sets the `disabled` attribute one tick after the submit event, so the browser still sends the clicked button's `name` and `value`. A button that was disabled before Litmus attached stays disabled. `v.destroy()` gives each button back its original state, including its label.

Old pages often submit with `<button type="button" onclick="validateNow()">`. Litmus does not treat that as a submit button. Add `data-lt-submit` to it. On old pages, `deforayValidator.init()` disables the buttons when it returns `true`. A form with `data-lt-disable-while-invalid` gets its buttons set as soon as the page loads.

```html
<button type="button" data-lt-submit onclick="validateNow()">Save</button>
```

### Restyling the inline messages

The inline message is a plain `<div class="lt-message">` placed after the field. For example, to float messages under fields without moving the layout:

```css
.field { position: relative; }
.lt-message {
  position: absolute; inset-inline-start: 0; top: 100%; z-index: 10;
  margin-top: 4px; padding: 4px 8px; border-radius: 6px;
  background: var(--lt-error); color: #fff;
}
.lt-message::before { background-color: #fff; }
```

Use `classes: { message: 'my-error' }` to use your own class names instead, or `data-lt-message="#somewhere"` to put a field's message somewhere else.

## Options

```js
new Litmus.Validator('#form', {
  display: 'inline',        // 'inline' | 'summary' | 'alert' | 'native' | 'none' | function | { field, list }, or an array
  highlight: true,          // red border on invalid fields
  preset: null,             // 'bootstrap5' | 'bootstrap4' | 'bootstrap3'
  container: null,          // for example '.form-group': this wrapper also gets classes.container
  showValid: false,         // mark valid fields green too
  live: true,               // re-check while the user types, once they have left the field or submitted
  handleSubmit: true,       // block the submit event while invalid
  onValid: null,            // (result, event) => {}: called instead of submitting, for example for AJAX
  onInvalid: null,          // (result, event) => {}
  focusInvalid: true,
  scroll: true,
  validateHidden: false,    // skip fields hidden with CSS; <input type="hidden"> with rules is always checked
  validateDisabled: false,
  nativeAttributes: true,
  legacyClasses: true,
  useTitle: false,
  messages: {},
  rules: {},                // rules for this form only
  summaryTarget: null,      // element or selector for the summary (see Summary placement)
  summaryPosition: 'top',   // 'top' | 'bottom' | 'before' | 'after'
  summaryTitle: 'Fix these errors:',
  disableWhileInvalid: false,     // true | 'disabled' (see Submit buttons)
  disableWhileSubmitting: false,  // true | a label such as 'Saving…'
  submitButtons: null,            // default: the form's submit buttons and [data-lt-submit]
  classes: { invalid: 'lt-invalid', valid: 'lt-valid', message: 'lt-message', summary: 'lt-summary', container: 'lt-has-error', disabled: 'lt-disabled' },
  injectStyles: true,
  nonce: null,              // CSP nonce for the injected <style>
});
```

### Methods

```js
const v = new Litmus.Validator('#form');

await v.validate();           // { valid, errors: [{ element, name, rule, message }], first }
v.validateSync();             // same, synchronously; async rules are skipped
await v.isValid();            // true or false, shows nothing
v.errors();                   // the errors currently shown
v.enableSubmit();             // enable the buttons after disableWhileSubmitting, for example when a save fails
await v.validateField('email');
v.showErrors({ email: 'This email is already registered.' }); // errors from the server
v.reset();
v.destroy();
Litmus.Validator.get('#form');  // the existing instance
```

### Events

Each event bubbles. A field fires `litmus:invalid` (detail: the error) when it becomes invalid and `litmus:valid` when it is fixed. The form fires `litmus:validated` (detail: the result) after each full check.

### AJAX forms

```js
new Litmus.Validator('#form', {
  onValid: async (result, event) => {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
    if (!res.ok) v.showErrors(await res.json());
  },
});
```

## Theming

Everything is a CSS variable, so a theme is a few lines and needs no selectors. Set the variables on `:root`, on one form, or on any container.

```css
:root {
  --lt-error: #d92d20;
  --lt-error-bg: #fff;
  --lt-error-ring: rgb(217 45 32 / 0.2);
  --lt-message-size: 0.75rem;
}
```

| Variable | Default |
| --- | --- |
| `--lt-error` | `#c4320a`: border, message and icon colour |
| `--lt-error-bg` | `#fffbfa`: invalid field background |
| `--lt-error-ring` | focus ring around an invalid field |
| `--lt-valid`, `--lt-valid-ring` | used with `showValid` |
| `--lt-ring-width` | `3px` |
| `--lt-message-size`, `--lt-message-weight`, `--lt-message-gap` | message text |
| `--lt-icon` | SVG mask for the message icon |
| `--lt-summary-bg`, `--lt-summary-border`, `--lt-summary-text`, `--lt-summary-radius` | summary box |
| `--lt-speed` | `160ms` |
| `--lt-disabled-opacity` | `0.55`: buttons disabled by `disableWhileInvalid` or `disableWhileSubmitting` |

Two variants are included. Add the class to any ancestor:

- `.lt-theme-dark` for dark backgrounds
- `.lt-theme-legacy` for the old yellow background and red border

To hide the icon: `.lt-message::before { display: none; }`.

To use your framework's classes instead, pass `preset: 'bootstrap5'`, or your own `classes`.

### Where messages go

A message goes after its field. For a checkbox or radio group it goes after the last option's `.form-check`, `.checkbox`, `.radio` or `<label>`. If the field is inside an `.input-group`, it goes after the group. For select2, chosen and tom-select it goes after the widget. To choose the place yourself:

```html
<input name="dob" data-lt-message="#dob-error"> <div id="dob-error"></div>
<!-- or -->
<div data-lt-message-for="dob"></div>
```

Fields inside `[data-lt-ignore]` are never validated.

## Migrating old projects

The legacy build defines everything the old file did, so pages need no changes.

### Step 1: swap the file

Replace the old `deforayValidation.js` with `litmus.legacy.js`, under either name. Existing code keeps working:

```js
flag = deforayValidator.init({ formId: 'userForm' });          // true or false, as before
flag = deforayValidator.init({ formId: 'userForm', useTitle: false });
```

As before, it reads the old classes and `title` messages, shows the first error in an `alert()`, and validates hidden and disabled fields. Two other things carry over:

- the global helpers some pages call directly: `isRequired`, `isNumeric`, `isEmail`, `isAlpha`, `isAlphaNum`, `minLength`, `maxLength`, `exactLength`, `confirmPassword`, `isRequiredCheckBox`, `hasClassName`. Helpers a page already defines are left alone.
- a replaced `deforayValidator.printError`

These old class names are understood: `isRequired`, `isEmail`, `isNumeric`, `isAlpha`, `isAlphaNum`, `confirmPassword`, `minLength_N`, `maxLength_N`, `exactLength_N`, `isNumericBetween_A_B`, `isMobile`, `isPincode`, `isValidPort`, `isValidSSL`, `useTitle`.

What changes on screen: invalid fields get a class instead of inline yellow/red styles; the highlight clears as soon as the field is fixed, and focus moves to the first error. Add `class="lt-theme-legacy"` to `<body>` to keep the old colours.

**Check what else your old copy contains.** Some copies picked up code that isn't validation, such as `dateFormat()` and `formatDate()`. Move it to its own file, for example `date-format.js`, before you swap. Project-specific checks belong in a plugin: see [Extending Litmus](#extending-litmus).

### Step 2: switch every form to inline messages with one line

```js
deforayValidator.defaults.display = 'inline';     // or 'summary', or ['summary', 'inline']
deforayValidator.defaults.preset = 'bootstrap3';  // AdminLTE 2 / Bootstrap 3 pages
```

Put it in the project's common footer. You can also do it per page: `deforayValidator.init({ formId: 'x', display: 'inline' })`.

### Step 3: move pages over when you touch them

```js
// before
function validateNow() {
  flag = deforayValidator.init({ formId: 'patientForm' });
  if (flag) { $.blockUI(); document.getElementById('patientForm').submit(); }
}

// after: no onclick needed, works with Enter, async rules supported
new Litmus.Validator('#patientForm', {
  onValid: () => { $.blockUI(); document.getElementById('patientForm').submit(); },
});
```

Classes can be swapped for `data-validate` at any pace; both work at the same time.

### Fixed bugs that change results

Some fields that used to fail will now pass, and the reverse:

| Old behaviour | Now |
| --- | --- |
| Empty optional `isNumeric` fields failed in some copies (the check returned `undefined`) | pass |
| Empty optional `isAlpha`, `isAlphaNum`, `minLength_N`, `maxLength_N` fields failed | pass; add `isRequired` if they must be filled |
| `isEmail` rejected `a+b@x.com` and TLDs over 6 letters, for example `.technology` | accepted |
| `isNumeric` accepted `0x1A` and `Infinity` | rejected |
| `isAlpha` passed anything containing one letter (`abc123!`) | letters and spaces only |
| `isRequired` passed a field of only spaces | fails |
| `isNumericBetween` called the wrong function and never worked | works |
| only the first error was ever shown | all errors, except in `alert` mode |

## License

MIT. See [LICENSE](LICENSE).

## Development

```sh
npm install
npm test        # builds dist/, then runs the jsdom tests against the built files
npm run build
```

The source is `src/litmus.js` and `src/litmus.css`. The build needs no tools beyond Node.
