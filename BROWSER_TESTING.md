# Browser testing

This package has no demo and no UI, so there is nothing to check in a browser here. Checks for an application that draws the legend:

- The legend is available as text or a table (use `Legend.classes` and `Legend.summary`), not only as colored swatches.
- "No data" is drawn apart from the classes and is announced.
- Swatches keep 3:1 against their outlines (`outlineFor`); labels keep 4.5:1 against their background.
- A ramp color that is not a hex color is refused when the ramp is checked (`checkRamp`), with the color's place in the message, not later as a wrong swatch.
