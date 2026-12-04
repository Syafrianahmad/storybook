---
'storybookui': minor
---

Right-to-left text and one announcement per failed submit:

- `Tabs`: in right-to-left text (`dir="rtl"` on the page or a box around it) the sliding underline sits under the selected tab, also when the tabs scroll or wrap; ArrowLeft moves to the next tab and ArrowRight to the previous one; the edge fades are on the right sides.
- `Switch`: in right-to-left text the knob is at the right when off and slides to the left when on, and the hint lines up with the label.
- `TextField`, `Select`, `Textarea`, `Checkbox` and `RadioGroup` take `announceError` (default `true`). Set it to `false` in a form whose error summary is announced on submit, so the field errors stay descriptions instead of alerts that talk over the summary.
