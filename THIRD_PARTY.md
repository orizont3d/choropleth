# Third-party material

## ColorBrewer color schemes

- Source: ColorBrewer by Cynthia Brewer, Mark Harrower and The Pennsylvania State University, http://colorbrewer.org
- License: Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0
- Taken: the 7-class hex values of five schemes (Blues, YlGnBu, YlOrRd, RdBu, PuOr), in `src/ramps.ts`. The resampling to 3 to 7 classes (OKLab) and the checks are original code.

## Algorithms (no code taken)

- OKLab: Bjorn Ottosson, "A perceptual color space for image processing" (2020). Public domain / MIT matrices.
- Color vision deficiency simulation: Machado, Oliveira and Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency" (2009), full-severity matrices.
- Natural breaks: Fisher, "On grouping for maximum homogeneity" (1958), the exact optimization behind Jenks natural breaks; written here as a dynamic program.
- WCAG 2.2 relative luminance and contrast ratio formulas (W3C).
