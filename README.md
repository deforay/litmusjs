# @deforay/litmus

Form validation declared in your markup. It has no dependencies, styles with CSS variables, and is backward compatible with the `deforayValidation.js` copied across Deforay projects.

- Errors appear next to each field, in a summary at the top, or in an `alert()`, as you choose
- Shows every error at once, and re-checks fields as the user fixes them
- Rules can be async, for example a uniqueness check on the server
- Accessible: sets `aria-invalid` and `aria-describedby`, moves focus to the first error, respects reduced motion
- Highlights the visible widget for select2, chosen and tom-select
- Presets for Bootstrap 3, 4 and 5
- About 8.5 KB minified and gzipped

Try it: [live demo](https://deforay.github.io/litmusjs/demo/). The same page is at `demo/index.html`.

## Install

### Production apps: copy the file

For apps that run on intranets or unreliable connections, copy the file into the project and serve it yourself. Validation then works offline, and the version changes only when you choose.

```sh
curl -L -o public/assets/js/litmus.legacy.min.js \
  https://github.com/deforay/litmusjs/raw/v1.0.0/dist/litmus.legacy.min.js
```

```html
<script src="/assets/js/litmus.legacy.min.js"></script>
```

To upgrade, download the new tag, read its release notes, and test the project's main forms.

### Demos, prototypes and other sites: jsDelivr

```html
<!-- New API: window.Litmus -->
<script src="https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.0.0/dist/litmus.min.js"
        integrity="sha384-iJqdVyWAVyUIbci1JyDgdpU0FoYe/PisLn0wxE872ncfaEIJhe5uJkAwfETywM5S"
        crossorigin="anonymous"></script>

<!-- New API plus deforayValidator.init() and the old helpers -->
<script src="https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.0.0/dist/litmus.legacy.min.js"
        integrity="sha384-mrtTmUMnZuBjHA7UgyHPECWtidaCBjvsBp9BK7fp+MmN3znUnMWR1r1WQPcGR7yO"
        crossorigin="anonymous"></script>
```

```js
// ES module
import { Validator } from 'https://cdn.jsdelivr.net/gh/deforay/litmusjs@1.0.0/dist/litmus.esm.min.js';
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
<input class="form-control isRequired isEmail" title="Please enter a valid email">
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

addRule('even', (value) => toNumber(value) % 2 === 0, 'Please enter an even number.');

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

## Messages

Messages are chosen in this order:

1. `data-msg-<rule>` on the field, e.g. `data-msg-required="Please enter the patient's name"`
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

## Options

```js
new Litmus.Validator('#form', {
  display: 'inline',        // 'inline' | 'summary' | 'alert' | 'none', or e.g. ['summary', 'inline']
  preset: null,             // 'bootstrap5' | 'bootstrap4' | 'bootstrap3'
  container: null,          // e.g. '.form-group': this wrapper also gets classes.container
  showValid: false,         // mark valid fields green too
  live: true,               // re-check while the user types, once they have left the field or submitted
  handleSubmit: true,       // block the submit event while invalid
  onValid: null,            // (result, event) => {}: called instead of submitting, e.g. for AJAX
  onInvalid: null,          // (result, event) => {}
  focusInvalid: true,
  scroll: true,
  validateHidden: false,    // skip fields hidden with CSS; <input type="hidden"> with rules is always checked
  validateDisabled: false,
  nativeAttributes: true,
  legacyClasses: true,
  useTitle: false,
  messages: {},
  summaryTarget: null,      // element or selector for the summary; default: top of the form
  summaryTitle: 'Please fix the following:',
  classes: { invalid: 'lt-invalid', valid: 'lt-valid', message: 'lt-message', summary: 'lt-summary', container: 'lt-has-error' },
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
| `isEmail` rejected `a+b@x.com` and TLDs over 6 letters, e.g. `.technology` | accepted |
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
