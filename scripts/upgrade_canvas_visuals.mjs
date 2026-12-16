import fs from 'fs';

console.log('--- Upgrading Remotion Visual Engine to Neat Canvas Aesthetic ---');

// 1. Upgrade VisualScenes.tsx
let vs = fs.readFileSync('src/remotion/compositions/VisualScenes.tsx', 'utf8');

// Update LectureChrome text styling
vs = vs.replace(
  `            color: t.subtitleColor,
            fontFamily: t.fontFamily,
            textTransform: 'uppercase',
            zIndex: 40,
          }}
        >
          {label}`,
  `            color: t.subtitleColor,
            fontFamily: t.headingFontFamily,
            textTransform: 'uppercase',
            zIndex: 40,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.accentColor, boxShadow: '0 0 8px ' + t.accentColor }} />
          {label}`
);

// Update ProgressBar
vs = vs.replace(
  `height: 6, background: 'rgba(255,255,255,0.08)', zIndex: 60 }}>
      <div style={{ width: \`\${(frame / Math.max(1, durationInFrames)) * 100}%\`, height: '100%', background: t.accentColor }} />`,
  `height: 5, background: 'rgba(255,255,255,0.06)', zIndex: 60 }}>
      <div style={{ width: \`\${(frame / Math.max(1, durationInFrames)) * 100}%\`, height: '100%', background: \`linear-gradient(90deg, \${t.accentColor}88, \${t.accentColor})\`, boxShadow: \`0 0 12px \${t.accentColor}\` }} />`
);

// Update BarChartScene bar labels and fonts
vs = vs.replace(
  `fontSize: 38, fontFamily: 'monospace', fontWeight: 700`,
  `fontSize: 38, fontFamily: t.mathFontFamily || 'monospace', fontWeight: 700`
);

// Update MatrixScene monospace fonts
vs = vs.replace(
  `fontSize: name.length > 14 ? fs - 8 : fs + 8, fontFamily: 'monospace', fontWeight: 800, color: t.accentColor`,
  `fontSize: name.length > 14 ? fs - 8 : fs + 8, fontFamily: t.mathFontFamily || 'monospace', fontWeight: 800, color: t.accentColor`
);
vs = vs.replace(
  `fontSize: fs, fontFamily: 'monospace', textAlign: 'center'`,
  `fontSize: fs, fontFamily: t.mathFontFamily || 'monospace', textAlign: 'center'`
);

// Update ComparisonScene titles
vs = vs.replace(
  `<div style={{ fontSize: 50, fontWeight: 800, color: t.subtitleColor, textAlign: 'center' }}><MathText text={leftTitle} /></div>`,
  `<div style={{ fontSize: 50, fontWeight: 800, fontFamily: t.headingFontFamily, color: t.subtitleColor, textAlign: 'center' }}><MathText text={leftTitle} /></div>`
);
vs = vs.replace(
  `<div style={{ fontSize: 50, fontWeight: 800, color: t.accentColor, textAlign: 'center' }}><MathText text={rightTitle} /></div>`,
  `<div style={{ fontSize: 50, fontWeight: 800, fontFamily: t.headingFontFamily, color: t.accentColor, textAlign: 'center' }}><MathText text={rightTitle} /></div>`
);

fs.writeFileSync('src/remotion/compositions/VisualScenes.tsx', vs, 'utf8');
console.log('✓ VisualScenes.tsx updated');

// 2. Upgrade TitleScene.tsx
let ts = fs.readFileSync('src/remotion/compositions/TitleScene.tsx', 'utf8');
ts = ts.replace(
  `fontFamily: theme.fontFamily,`,
  `fontFamily: theme.fontFamily,\n        letterSpacing: '-0.3px',`
);
ts = ts.replace(
  `fontSize: '72px',
          fontWeight: 800,
          textAlign: 'center',`,
  `fontSize: '76px',
          fontWeight: 800,
          fontFamily: theme.headingFontFamily,
          letterSpacing: '-1.5px',
          textAlign: 'center',`
);
ts = ts.replace(
  `fontWeight: 700,
            letterSpacing: '3px',
            textTransform: 'uppercase',`,
  `fontWeight: 700,
            fontFamily: theme.headingFontFamily,
            letterSpacing: '3px',
            textTransform: 'uppercase',`
);
fs.writeFileSync('src/remotion/compositions/TitleScene.tsx', ts, 'utf8');
console.log('✓ TitleScene.tsx updated');

// 3. Upgrade OutroScene.tsx
let os = fs.readFileSync('src/remotion/compositions/OutroScene.tsx', 'utf8');
os = os.replace(
  `fontSize: '64px',
            fontWeight: 800,
            margin: '0 0 20px 0',
            color: theme.textColor,
            letterSpacing: '-1px',`,
  `fontSize: '68px',
            fontWeight: 800,
            fontFamily: theme.headingFontFamily,
            margin: '0 0 20px 0',
            color: theme.textColor,
            letterSpacing: '-1.5px',`
);
os = os.replace(
  `fontWeight: 700,
              fontSize: '22px',
              letterSpacing: '1px',`,
  `fontWeight: 700,
              fontFamily: theme.headingFontFamily,
              fontSize: '22px',
              letterSpacing: '1.5px',`
);
fs.writeFileSync('src/remotion/compositions/OutroScene.tsx', os, 'utf8');
console.log('✓ OutroScene.tsx updated');

// 4. Upgrade CodeSnippetScene.tsx
let cs = fs.readFileSync('src/remotion/compositions/CodeSnippetScene.tsx', 'utf8');
cs = cs.replace(
  `<h2 style={{ fontSize: '46px', fontWeight: 800, margin: '0 0 6px 0', color: theme.textColor }}>`,
  `<h2 style={{ fontSize: '48px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: '0 0 6px 0', color: theme.textColor }}>`
);
cs = cs.replace(
  `fontFamily: 'Consolas, "Fira Code", Monaco, monospace',`,
  `fontFamily: theme.codeFontFamily || 'Consolas, "Fira Code", Monaco, monospace',`
);
fs.writeFileSync('src/remotion/compositions/CodeSnippetScene.tsx', cs, 'utf8');
console.log('✓ CodeSnippetScene.tsx updated');

// 5. Upgrade MathFormulaScene.tsx
let ms = fs.readFileSync('src/remotion/compositions/MathFormulaScene.tsx', 'utf8');
ms = ms.replace(
  `<h2 style={{ fontSize: '50px', fontWeight: 800, margin: 0, color: theme.textColor }}>`,
  `<h2 style={{ fontSize: '54px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: 0, color: theme.textColor }}>`
);
ms = ms.replace(
  `fontWeight: 700,
            letterSpacing: '2px',
            textTransform: 'uppercase',`,
  `fontWeight: 700,
            fontFamily: theme.headingFontFamily,
            letterSpacing: '2px',
            textTransform: 'uppercase',`
);
fs.writeFileSync('src/remotion/compositions/MathFormulaScene.tsx', ms, 'utf8');
console.log('✓ MathFormulaScene.tsx updated');

// 6. Upgrade DiagramPresenterScene.tsx
let ds = fs.readFileSync('src/remotion/compositions/DiagramPresenterScene.tsx', 'utf8');
ds = ds.replace(
  `<h2 style={{ fontSize: '48px', fontWeight: 800, margin: '0 0 8px 0', color: theme.textColor }}>`,
  `<h2 style={{ fontSize: '52px', fontWeight: 800, fontFamily: theme.headingFontFamily, letterSpacing: '-0.8px', margin: '0 0 8px 0', color: theme.textColor }}>`
);
fs.writeFileSync('src/remotion/compositions/DiagramPresenterScene.tsx', ds, 'utf8');
console.log('✓ DiagramPresenterScene.tsx updated');

// 7. Upgrade MotionKit.tsx
let mk = fs.readFileSync('src/remotion/compositions/MotionKit.tsx', 'utf8');
mk = mk.replace(
  `fontFamily: 'Inter, Arial, sans-serif'`,
  `fontFamily: "'Helvetica Neue', Helvetica, 'Jost', Arial, sans-serif"`
);
mk = mk.replace(
  `<div style={{ fontSize: 54, fontWeight: 800, letterSpacing: -1.2 }}>{renderMath(heading)}</div>`,
  `<div style={{ fontSize: 54, fontWeight: 800, letterSpacing: -1.2, fontFamily: "'Futura', 'Jost', 'Helvetica Neue', Arial, sans-serif" }}>{renderMath(heading)}</div>`
);
fs.writeFileSync('src/remotion/compositions/MotionKit.tsx', mk, 'utf8');
console.log('✓ MotionKit.tsx updated');

console.log('--- All components upgraded successfully ---');

