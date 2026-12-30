'use strict';
/** node wheels.js <folder> [tree]: the staged wheel of a tree (this one, or a checkout with the proposal merged) as a page that can sit in a frame. before.html without a tree, after.html with one. */
const fs = require('fs'), path = require('path'), OUT = process.argv[2], tree = process.argv[3], { TMP } = require(path.resolve(tree || path.join(__dirname, '../..'), 'tools/audit-premiere.js'));
let s = fs.readFileSync(path.join(TMP, 'quick.html'), 'utf8'); const put = (a, b) => { if (s.split(a).length !== 2) throw Error(a); s = s.replace(a, () => b); };
/* a preview is opened again when it has gone */
put('</body>', `<script>(function(){var gone=0;setInterval(function(){gone=document.querySelector('.pie-ov:not(.gone),.qk-done,.qs,.pro-pick')?0:gone+1;if(gone>5&&window.__app)location.reload()},150)})();</script></body>`);
/* the ground of the window: Windows cuts it away, a frame does not */
s = s.replace('</head>', () => '<style>html,body,.app-quick{background:transparent!important}</style></head>');
fs.writeFileSync(path.join(OUT, tree ? 'after.html' : 'before.html'), s); fs.rmSync(TMP, { recursive: true, force: true });
