# P&ID symbols

This directory has the symbols of the process and instrumentation diagrams.
Each symbol file has its SVG drawing and its connection points.

## Components

- The plain component shows only the symbol.
- The connectable component adds the handles for the diagram editor.
- Shared components give all symbols the same sizing, rotation, and handles.

## Placement on the grid

The editor places each symbol by one reference point on its 10 px grid:

| Symbol                 | Reference point                          |
| ---------------------- | ---------------------------------------- |
| Equipment              | the measured center of its outlet handle |
| Three-way valve        | one of its current source handles        |
| Gas vent, note, sample | its visual center                        |

- Other handles keep their positions in the drawing.
- The editor aligns existing diagrams when they open. It stores the new
  positions when the user saves the diagram.
- A junction has a 20 px drawing box. Each arm uses the kind and weight of its
  line. For example, an arm on a traced pipe has the tracer.

## Drawing sizes

| Symbol group                                | Size                       |
| ------------------------------------------- | -------------------------- |
| Valves                                      | view box `0 0 32 32`       |
| Circular bodies, for example pumps and fans | 40 units diameter          |
| Other heat exchangers                       | 40 units longest dimension |
| Major equipment                             | 56 units long axis         |
| Compact symbols                             | 40 units long axis         |
| Inline fittings                             | 32 units                   |

- The same sizes in a group keep symbols comparable, also after rotation.
- Lines and stubs can extend past the body, so a view box can be larger than
  the body.

## Lines and styles

- Each drawing uses the class `pid-symbol-drawing`. It sets fill, color, line
  width, caps, and joins. A path has only its geometry.
- Process lines also use `--pid-line-width`, so symbols and lines have the same
  weight.
- Secondary details use the class `pid-symbol-detail` and
  `--pid-detail-line-width`.
- The SVG surface shows strokes outside the view box. SVG centers a stroke on
  its path, so an outline at the edge would otherwise be cut.

## Adding a drawing

1. Put the original SVG into `vendor/pid-symbols/`.
2. Run it through the SVGO configuration in `scripts/pid-symbols/`. It removes
   presentation attributes and flattens transforms.
3. Check the output. Then copy the path data into a symbol component.
