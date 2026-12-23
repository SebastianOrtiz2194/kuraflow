/** Colours, sizes, corners and shadows come from src/app/tokens.css, and those of the drawings from scenery.css. */
const config = {
  rules: {
    'color-no-hex': [true, { message: 'Use a colour from tokens.css' }],
    'color-named': ['never', { message: 'Use a colour from tokens.css' }],
    'function-disallowed-list': [
      ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch'],
      { message: 'Use a colour from tokens.css' },
    ],
    'declaration-property-value-allowed-list': [
      {
        'font-size': [/^var\(--text-/, /^[\d.]+em$/, 'inherit'],
        'font-family': [/^var\(--font-/, 'inherit'],
        'border-radius': [/^var\(--radius-/, /^[0-4](px)?$/, '50%', 'inherit'],
        'box-shadow': [/^var\(--shadow-/, /^(inset )?0 0 0 [\d.]+px var\(--color-/, 'none'],
      },
      { message: 'Use a value from tokens.css' },
    ],
    'no-duplicate-selectors': true,
    'declaration-block-no-duplicate-properties': true,
  },
  overrides: [
    {
      files: ['src/app/tokens.css', 'src/app/scenery.css'],
      rules: {
        'color-no-hex': null,
      },
    },
  ],
};

export default config;
