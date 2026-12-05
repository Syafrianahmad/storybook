// The words of each component's docs page (ComponentDocs.tsx): the lead, when to use it, its keyboard and its ARIA.
// Docs only: src/index.ts never imports it.
//
// Every keyboard and ARIA row names the test that proves it: a story in the component's stories file whose play (or a
// helper the story uses) contains `code`, or a check in scripts/check-browser.mjs that opens the story `check` and
// contains `code` before it opens the next one. componentGuides.test.ts fails when a story or a check is gone or no longer
// contains its code, so a row cannot outlive its test. A row with no test is not allowed: say it in `note` instead.

/** The test behind a row: a story's play, or a real-browser check in check-browser.mjs. */
export type Proof = { story: string; code: string } | { check: string; code: string }

export type KeyRow = { keys: string; action: string; proof: Proof }
export type AriaRow = { kind: 'Role' | 'Attribute' | 'Name' | 'Announcement'; what: string; meaning: string; proof: Proof }

export type Guide = {
  /** One sentence: what it is and what it is for. */
  lead: string
  use: string[]
  avoid: string[]
  keyboard: KeyRow[]
  /** Said under the keyboard table: keys the browser handles, or why there are none. */
  keyboardNote?: string
  aria: AriaRow[]
}

const tab = 'userEvent.tab()'
const shiftTab = 'userEvent.tab({ shift: true })'
const space = "keyboard(' ')"

/** By the stories' title, such as 'Components/Button'. */
export const GUIDES: Record<string, Guide> = {
  'Components/Accordion': {
    lead: 'Sections that open and close under their headings, built on native <details> and <summary>.',
    use: ['A long page where people need only some sections, such as questions and answers.', 'Detail that most people can skip.'],
    avoid: ['Content everyone needs: do not hide it.', 'Switching between views of one thing: use Tabs.', 'Navigation between pages.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the next heading.', proof: { story: 'Opening', code: tab } },
      { keys: 'Enter', action: 'Opens or closes the section.', proof: { check: 'components-accordion--default', code: "press('Enter')" } },
      { keys: 'Space', action: 'Opens or closes the section.', proof: { check: 'components-accordion--default', code: "press(' ')" } },
    ],
    aria: [
      { kind: 'Attribute', what: 'open on <details>', meaning: 'The browser reads the heading as expanded or collapsed from it. Sections open on their own, not one at a time.', proof: { story: 'Opening', code: "toHaveAttribute('open')" } },
    ],
  },
  'Components/Alert': {
    lead: 'A message in a live region, read out when it appears without moving focus.',
    use: ['The result of an action: saved, sent, failed.', 'A notice about the whole page, such as planned maintenance.'],
    avoid: ['An error on one field: give the field its error.', 'A message that needs a decision: use Dialog.', 'Text that never changes: plain text needs no live region.'],
    keyboard: [],
    keyboardNote: 'None: an alert is not a tab stop, and it never takes focus, so the person stays where they were.',
    aria: [
      { kind: 'Role', what: 'status (default)', meaning: 'Polite: read when the screen reader is done speaking.', proof: { story: 'Status', code: "getByRole('status')" } },
      { kind: 'Role', what: 'alert', meaning: 'Interrupts. Only for something the person must act on now.', proof: { story: 'Urgent', code: "getByRole('alert')" } },
      { kind: 'Attribute', what: 'aria-atomic="true"', meaning: 'The whole message is read, not only the part that changed.', proof: { story: 'Status', code: 'aria-atomic' } },
      { kind: 'Attribute', what: 'aria-hidden="true" on the icon', meaning: 'The icon is drawn only; the variant word says the same.', proof: { story: 'Variants', code: "toHaveAttribute('aria-hidden', 'true')" } },
      { kind: 'Announcement', what: '“Success: Draft saved.”', meaning: 'The hidden variant word first, then the message. The region is in the page before, empty, and is filled in place.', proof: { story: 'Status', code: 'Success: Draft saved.' } },
      { kind: 'Announcement', what: 'Urgent: focus stays put', meaning: 'An alert is read without moving focus from the button that caused it.', proof: { story: 'Urgent', code: 'toHaveFocus()' } },
    ],
  },
  'Components/Badge': {
    lead: 'A short status label, such as Published or Failed, with an icon and a hidden status word.',
    use: ['The state of an item in a list or a table.', 'A count beside a heading.'],
    avoid: ['Anything people press: a badge is not a button or a link.', 'A message: use Alert.', 'Long text: keep it to a word or two.'],
    keyboard: [],
    keyboardNote: 'None: a badge is text, not a tab stop.',
    aria: [
      { kind: 'Attribute', what: 'No tabindex', meaning: 'Not focusable: Tab goes past it.', proof: { story: 'NotInTabOrder', code: tab } },
      { kind: 'Attribute', what: 'aria-hidden="true" on the icon', meaning: 'The icon is drawn only; the status word says the same.', proof: { story: 'Default', code: "toHaveAttribute('aria-hidden', 'true')" } },
      { kind: 'Announcement', what: 'Hidden status word', meaning: '“Danger 3”: the variant word is read before the text. Translate it with variantLabel, or pass "" when the text says it.', proof: { story: 'VariantLabel', code: "toHaveTextContent('Bahaya 3')" } },
      { kind: 'Attribute', what: 'aria-label only with a role', meaning: 'ARIA forbids naming a plain <span>, so aria-label needs a role such as status.', proof: { story: 'NamingRequiresRole', code: "toHaveAttribute('role', 'status')" } },
    ],
  },
  'Components/Button': {
    lead: 'A native <button> for an action on the page, in three variants and two sizes.',
    use: ['An action: save, delete, open a dialog.', 'Primary for the one main action of a view, secondary for the rest.', 'Danger for an action that destroys something.'],
    avoid: ['Going to another page: use a link.', 'Two primary buttons side by side.', 'A disabled button with no word on why: say what is missing.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the button.', proof: { story: 'Keyboard', code: tab } },
      { keys: 'Enter', action: 'Presses it.', proof: { story: 'Keyboard', code: '{Enter}' } },
      { keys: 'Space', action: 'Presses it.', proof: { story: 'Keyboard', code: space } },
    ],
    aria: [
      { kind: 'Role', what: 'button (native)', meaning: 'type="button" by default, so it never submits a form by accident.', proof: { story: 'Keyboard', code: "getByRole('button'" } },
      { kind: 'Attribute', what: 'aria-busy="true" while loading', meaning: 'Focus stays on the button, and presses are ignored until it is done.', proof: { story: 'Loading', code: 'aria-busy' } },
      { kind: 'Attribute', what: 'disabled', meaning: 'Skipped by Tab and never fires.', proof: { story: 'Disabled', code: 'not.toHaveFocus()' } },
    ],
  },
  'Components/Checkbox': {
    lead: 'A native checkbox with its label, an optional hint and an error.',
    use: ['A yes or no choice that takes effect when the form is sent.', 'Several independent choices from a list.'],
    avoid: ['A setting that applies at once: use Switch.', 'One choice out of several: use RadioGroup.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the box.', proof: { story: 'Toggle', code: tab } },
      { keys: 'Space', action: 'Ticks or clears it.', proof: { story: 'Toggle', code: space } },
    ],
    aria: [
      { kind: 'Role', what: 'checkbox (native)', meaning: 'Named by the label beside it.', proof: { story: 'Toggle', code: "getByRole('checkbox', { name: label })" } },
      { kind: 'Attribute', what: 'aria-invalid="true"', meaning: 'Set while there is an error.', proof: { story: 'WithError', code: 'aria-invalid' } },
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The hint, then the error, are the description.', proof: { story: 'WithError', code: 'toHaveAccessibleDescription' } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/Combobox': {
    lead: 'A text field that filters a list of options as you type, with the keys of the WAI-ARIA editable combobox with list autocomplete.',
    use: ['One choice out of a long list people know by name, such as a time zone, a country or a person.', 'A list too long to scroll through, where typing a few letters is faster.'],
    avoid: [
      'A short list, up to about fifteen options: use Select, which is native and needs no typing.',
      'Two to about six choices: use RadioGroup, so all show at once.',
      'Free text with suggestions: this field only accepts an option from the list.',
      'Actions: use MenuButton.',
    ],
    keyboard: [
      { keys: 'ArrowDown', action: 'Opens the list on the first option, or moves to the next one. Skips disabled options and wraps at the end.', proof: { story: 'Keyboard', code: '{ArrowDown}' } },
      { keys: 'ArrowUp', action: 'Opens the list on the last option, or moves to the one before.', proof: { story: 'Keyboard', code: '{ArrowUp}' } },
      { keys: 'Alt+ArrowDown', action: 'Opens the list without moving the highlight.', proof: { story: 'AltArrows', code: '{Alt>}{ArrowDown}{/Alt}' } },
      { keys: 'Alt+ArrowUp', action: 'Chooses the highlighted option and closes the list.', proof: { story: 'AltArrows', code: '{Alt>}{ArrowUp}{/Alt}' } },
      { keys: 'Enter', action: 'Chooses the highlighted option and closes the list. With the list closed, it submits the form as in any field.', proof: { story: 'Keyboard', code: '{Enter}' } },
      { keys: 'Escape', action: 'Closes the list and keeps the text. A second Escape clears the field.', proof: { story: 'EscapeTwice', code: '{Escape}' } },
      { keys: 'Home, End', action: 'Move the text cursor to the start or the end of the field, as in any text field.', proof: { check: 'components-combobox--default', code: "press('Home')" } },
      { keys: 'Tab', action: 'Leaves the field and closes the list without choosing the highlighted option; an option chosen before stays.', proof: { story: 'TabCloses', code: tab } },
      { keys: 'Typing', action: 'Filters the list and opens it, with nothing highlighted.', proof: { story: 'Filtering', code: "keyboard('LO')" } },
    ],
    keyboardNote: 'Tab does not choose the highlighted option (manual selection, as in the WAI-ARIA example): a choice is made only with Enter, Alt+ArrowUp or a click. The arrow button is not a tab stop; the keys above open the list.',
    aria: [
      { kind: 'Role', what: 'combobox on the text field', meaning: 'Named by the label; the hint, then the error, are its description.', proof: { story: 'Default', code: "getByRole('combobox', { name: 'Time zone' })" } },
      { kind: 'Attribute', what: 'aria-autocomplete="list"', meaning: 'Typing filters the list; the text is not completed in the field.', proof: { story: 'Default', code: 'aria-autocomplete' } },
      { kind: 'Attribute', what: 'aria-expanded, aria-controls', meaning: 'true while the list shows options; it points at the listbox.', proof: { story: 'Default', code: 'aria-controls' } },
      { kind: 'Attribute', what: 'aria-activedescendant', meaning: 'The id of the highlighted option. DOM focus stays in the field, so the person can keep typing.', proof: { story: 'Keyboard', code: 'active(input)' } },
      { kind: 'Role', what: 'listbox, option', meaning: 'The list is named by the same label.', proof: { story: 'Default', code: "getByRole('listbox', { name: 'Time zone' })" } },
      { kind: 'Attribute', what: 'aria-selected on the chosen option', meaning: 'Shown with a tick and bold text, not by colour alone.', proof: { story: 'Keyboard', code: "toHaveAttribute('aria-selected', 'true')" } },
      { kind: 'Attribute', what: 'aria-disabled="true" on an option', meaning: 'Read, but skipped by the arrow keys and not chosen by a click.', proof: { story: 'Keyboard', code: 'aria-disabled' } },
      { kind: 'Announcement', what: '“3 results”, “No results”', meaning: 'A polite status, said once typing pauses for half a second, so it does not talk over each key.', proof: { story: 'Filtering', code: '3 results' } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/Dialog': {
    lead: 'A modal question on the native <dialog>: focus moves in, stays in, and comes back when it closes.',
    use: ['A decision that must be made before going on, such as confirming a delete.', 'A short task that needs the page out of the way.'],
    avoid: ['A message that needs no answer: use Alert.', 'Long forms or content people want to compare with the page.', 'Opening one dialog from another.'],
    keyboard: [
      { keys: 'On open', action: 'Focus goes to the first control, the safest action.', proof: { story: 'FocusAndTrap', code: 'expect(keep).toHaveFocus()' } },
      { keys: 'Tab, Shift+Tab', action: 'Move between the controls and wrap at the ends; the page behind is never reached.', proof: { story: 'FocusAndTrap', code: shiftTab } },
      { keys: 'Escape', action: 'Closes it, and focus returns to the button that opened it.', proof: { story: 'EscapeCloses', code: '{Escape}' } },
    ],
    aria: [
      { kind: 'Role', what: 'dialog (native, modal)', meaning: 'The page behind is inert while it is open.', proof: { story: 'Default', code: "findByRole('dialog')" } },
      { kind: 'Name', what: 'The title', meaning: 'Read as the dialog’s name.', proof: { story: 'Default', code: 'toHaveAccessibleName(title)' } },
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The description sentence is read after the name.', proof: { story: 'Default', code: 'toHaveAccessibleDescription(description)' } },
      { kind: 'Name', what: 'Close button', meaning: '“Close” by default; translate it with closeLabel.', proof: { story: 'CloseLabel', code: "name: 'Tutup'" } },
    ],
  },
  'Components/MenuButton': {
    lead: 'A button that opens a short menu of actions, with the keys of the WAI-ARIA menu button pattern.',
    use: ['A handful of actions on one item that would crowd the page as buttons.', 'An account menu.'],
    avoid: ['Choosing a value for a form: use Select or RadioGroup.', 'Navigation between pages.', 'One action: use Button.'],
    keyboard: [
      { keys: 'ArrowDown', action: 'On the button: opens the menu on its first item. In the menu: the next item, wrapping at the end.', proof: { story: 'Keyboard', code: '{ArrowDown}' } },
      { keys: 'ArrowUp', action: 'On the button: opens the menu on its last item. In the menu: the item before.', proof: { story: 'ArrowUpOpens', code: '{ArrowUp}' } },
      { keys: 'Home, End', action: 'The first or the last item.', proof: { story: 'Keyboard', code: '{Home}' } },
      { keys: 'Escape', action: 'Closes the menu; focus goes back to the button.', proof: { story: 'Keyboard', code: '{Escape}' } },
      { keys: 'Tab', action: 'Closes the menu without choosing.', proof: { story: 'TabCloses', code: tab } },
    ],
    aria: [
      { kind: 'Attribute', what: 'aria-haspopup="menu"', meaning: 'The button says it opens a menu.', proof: { story: 'Default', code: 'aria-haspopup' } },
      { kind: 'Attribute', what: 'aria-expanded', meaning: 'true while the menu is open, false when closed.', proof: { story: 'Default', code: 'aria-expanded' } },
      { kind: 'Role', what: 'menu, menuitem', meaning: 'The menu is named by its button.', proof: { story: 'Default', code: "findByRole('menu', { name: 'Actions' })" } },
      { kind: 'Attribute', what: 'aria-disabled="true" with no items', meaning: 'The button stays in the tab order but does not open.', proof: { story: 'EmptiedKeepsFocus', code: 'aria-disabled' } },
    ],
  },
  'Components/RadioGroup': {
    lead: 'One choice out of a few, as native radios in a <fieldset> with a legend.',
    use: ['One answer out of two to about six, all visible at once.'],
    avoid: ['Many options: use Select.', 'Several answers at once: use Checkbox.', 'A setting that applies at once on its own: use Switch.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves into the group, on the chosen radio or the first one; Tab again leaves the group.', proof: { story: 'Keyboard', code: tab } },
      { keys: 'ArrowDown, ArrowUp', action: 'Move to the next or previous choice and select it.', proof: { story: 'Keyboard', code: '{ArrowDown}' } },
      { keys: 'ArrowRight, ArrowLeft', action: 'The same, for choices on one row.', proof: { story: 'Horizontal', code: '{ArrowRight}' } },
    ],
    aria: [
      { kind: 'Role', what: 'group (native <fieldset>)', meaning: 'Named by the legend, so the question is read before the choices.', proof: { story: 'WithError', code: "getByRole('group', { name: legend })" } },
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The hint, then the error, are the group’s description.', proof: { story: 'WithError', code: 'toHaveAccessibleDescription' } },
      { kind: 'Attribute', what: 'aria-invalid="true" on each radio', meaning: 'The error state reaches the choice that has focus.', proof: { story: 'WithError', code: 'aria-invalid' } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/Select': {
    lead: 'A native <select> with the library’s label, hint and error.',
    use: ['One choice out of many, such as a country or a day.'],
    avoid: ['Two to about six choices that fit on screen: use RadioGroup, so all show at once.', 'Actions: use MenuButton.'],
    keyboard: [{ keys: 'Tab', action: 'Moves to the select.', proof: { story: 'Default', code: tab } }],
    keyboardNote: 'Inside it, the keys are the browser’s own for a native select (arrows, typing a letter, opening the list); they are not tested here.',
    aria: [
      { kind: 'Role', what: 'combobox (native <select>)', meaning: 'Named by the label.', proof: { story: 'Default', code: "getByRole('combobox', { name: 'Summary day' })" } },
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The hint, then the error.', proof: { story: 'Default', code: 'toHaveAccessibleDescription' } },
      { kind: 'Name', what: '“(required)” in the name', meaning: 'Said in words, not only with a mark.', proof: { story: 'WithError', code: 'Region (required)' } },
      { kind: 'Attribute', what: 'aria-hidden="true" on the arrow', meaning: 'The drawn arrow is not read.', proof: { story: 'Default', code: "toHaveAttribute('aria-hidden', 'true')" } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/Switch': {
    lead: 'An on and off setting that applies at once, as a native checkbox with role="switch".',
    use: ['A setting that takes effect the moment it changes, such as notifications.'],
    avoid: ['A choice that waits for a Save button: use Checkbox.', 'A label that says On or Off: the state is read already.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the switch.', proof: { story: 'Default', code: tab } },
      { keys: 'Space', action: 'Turns it on or off.', proof: { story: 'Default', code: space } },
    ],
    aria: [
      { kind: 'Role', what: 'switch', meaning: 'Read as on or off, from the native checked state.', proof: { story: 'Default', code: "getByRole('switch'" } },
      { kind: 'Name', what: 'The label only', meaning: 'It names the setting, with no On or Off in it.', proof: { story: 'Default', code: 'queryByText(/^(on|off)$/i)' } },
    ],
  },
  'Components/Table': {
    lead: 'A data table with a caption, row headers and sortable columns that stays readable on a narrow screen.',
    use: ['Data people compare across rows and columns.'],
    avoid: ['Layout: use CSS grid.', 'A list of single items: use a list.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the next sort button (and first to the scroll area, when the table is wider than its box).', proof: { story: 'Default', code: tab } },
      { keys: 'Enter, Space', action: 'Sorts by that column: ascending, then descending.', proof: { story: 'Default', code: '{Enter}' } },
      { keys: 'Tab (wide table)', action: 'Moves first to the scroll area around the table, before the sort buttons.', proof: { story: 'Wide', code: tab } },
    ],
    keyboardNote: 'When the scroll area has focus, the browser’s arrow keys scroll it sideways.',
    aria: [
      { kind: 'Name', what: 'The caption', meaning: 'Names the table, also when hidden with captionHidden.', proof: { story: 'HiddenCaption', code: "getByRole('table', { name: 'Team members' })" } },
      { kind: 'Attribute', what: 'aria-sort on the sorted header', meaning: 'ascending or descending; no other header has it.', proof: { story: 'Default', code: 'aria-sort' } },
      { kind: 'Role', what: 'region on the scroll area', meaning: 'A named, focusable area, so a keyboard can scroll it.', proof: { story: 'Wide', code: "findByRole('region', { name: 'Releases' })" } },
    ],
  },
  'Components/Tabs': {
    lead: 'Views of one thing in panels, one at a time, with the keys of the WAI-ARIA tabs pattern.',
    use: ['Related views people switch between, such as Overview and Settings of one project.'],
    avoid: ['Steps people must do in order.', 'Navigation between pages.', 'Content people need to compare side by side.'],
    keyboard: [
      { keys: 'Tab', action: 'Enters on the selected tab; the next Tab goes to the panel.', proof: { story: 'OneTabStop', code: tab } },
      { keys: 'ArrowRight, ArrowLeft', action: 'The next or previous tab, selected at once; wraps at the ends. Reversed in right-to-left.', proof: { story: 'Navigation', code: '{ArrowRight}' } },
      { keys: 'Home, End', action: 'The first or the last tab.', proof: { story: 'Navigation', code: '{End}' } },
    ],
    aria: [
      { kind: 'Role', what: 'tablist, tab, tabpanel', meaning: 'The list is named by `label`; each panel by its tab.', proof: { story: 'Default', code: "getByRole('tablist', { name: 'About Tabs' })" } },
      { kind: 'Attribute', what: 'aria-selected', meaning: 'true on the selected tab, false on the others.', proof: { story: 'Default', code: 'aria-selected' } },
      { kind: 'Attribute', what: 'aria-controls', meaning: 'Ties each tab to its panel.', proof: { story: 'Default', code: 'aria-controls' } },
    ],
  },
  'Components/Textarea': {
    lead: 'A text field for several lines, with an optional count of characters left.',
    use: ['Free text longer than one line, such as a message or a note.'],
    avoid: ['A short single value such as a name: use TextField.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the field.', proof: { story: 'Default', code: tab } },
      { keys: 'Enter', action: 'A new line, not a submit.', proof: { story: 'Default', code: '{Enter}' } },
    ],
    aria: [
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The hint, the count, then the error.', proof: { story: 'WithCount', code: 'toHaveAccessibleDescription' } },
      { kind: 'Announcement', what: 'Characters left', meaning: 'Read on its own only near the limit and at it, not on every key.', proof: { story: 'WithCount', code: "getByRole('status')" } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/TextField': {
    lead: 'A native text input with a visible label, an optional hint and an error.',
    use: ['A short single value: a name, an email, a number.'],
    avoid: ['Several lines: use Textarea.', 'A placeholder in place of the label.'],
    keyboard: [
      { keys: 'Tab', action: 'Moves to the field.', proof: { story: 'Typing', code: tab } },
      { keys: 'Typing', action: 'Fills it; each change calls onChange.', proof: { story: 'Typing', code: "keyboard('mira')" } },
    ],
    aria: [
      { kind: 'Name', what: 'The label, with “(required)”', meaning: 'Said in words, not only with a mark.', proof: { story: 'Required', code: 'Email (required)' } },
      { kind: 'Attribute', what: 'aria-invalid="true"', meaning: 'Set while there is an error.', proof: { story: 'WithError', code: 'toBeInvalid()' } },
      { kind: 'Attribute', what: 'aria-describedby', meaning: 'The hint, then the error.', proof: { story: 'WithError', code: 'toHaveAccessibleDescription' } },
      { kind: 'Announcement', what: 'The error', meaning: 'Read once when it appears (role="alert"), unless announceError is false.', proof: { story: 'WithError', code: "getByRole('alert')" } },
    ],
  },
  'Components/VisuallyHidden': {
    lead: 'Text that screen readers read and the screen does not show.',
    use: ['The name of an icon-only button.', 'A caption or a count that the layout already shows another way.'],
    avoid: ['A focusable control: it would take focus where nobody can see it.', 'Hiding content from everyone: use the hidden attribute.'],
    keyboard: [],
    keyboardNote: 'None: the text is not a tab stop; Tab goes to the control it names.',
    aria: [
      { kind: 'Name', what: 'Names its control', meaning: 'Inside an icon-only button, it is the button’s name.', proof: { story: 'Default', code: "getByRole('button', { name: 'Delete row' })" } },
      { kind: 'Attribute', what: 'aria-hidden="true" on the icon', meaning: 'The icon is drawn only.', proof: { story: 'Default', code: 'aria-hidden="true"' } },
    ],
  },
}
