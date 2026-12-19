// Ilustraciones originales. Se reproducen solo bajo pedido.
const dibujos={
 epico:['#552657','#ed7444','#ffdc89',`<circle cx="239" cy="82" r="61" fill="#ffe8a8"/>
 <path fill="#be533a" d="M0 80L53 61 128 96 230 79 320 68V180H0"/>
 <path fill="#722e38" d="M0 100L90 95 180 139 320 91V180H0"/>
 <g fill="#301b31"><path d="M0 162L68 126H213L320 160V180H0M51 62L133 26 214 62ZM58 65H208V72H58ZM52 121H216V127H52Z"/>
 ${Array.from({length:7},(_,i)=>`<path d="M${64+i*21} 70h14l-2 7v38l2 7h-14l2-7V77Z"/>`).join('')}
 <path d="M249 143l6-26 8-5 4-10 5 10 7 6-1 31-14-6-8 9Z M279 94h2v57h-2Z"/></g>
 <path fill="#ce3320" d="M261 114Q246 106 220 135L254 130Z"/>`],
 animacion2d:['#1387a7','#96dfd2','#fff1ad',`<circle cx="80" cy="54" r="34" fill="#fff6cc"/>
 <path fill="#fff9e2" d="M140 64q18-14 32-8q12-35 44-2q21-9 35 10ZM0 85q20-16 35-3l46 3Z"/>
 <path fill="#268e87" d="M0 87Q97 157 207 87T340 100V180H0"/>
 <path fill="#0b525b" d="M0 164Q172 68 320 130V180H0"/>
 <g fill="#ff642e" stroke="#612834" stroke-width="2"><path d="M218 130Q149 143 137 95Q171 123 204 94L226 71L243 133Z"/><path d="M197 43L224 65L255 39L251 89L227 106L199 89Z"/></g>
 <path fill="#fff3ce" d="M199 79Q221 72 226 96Q236 74 251 79L250 90L227 106L199 89ZM139 98L162 106L155 117Z"/>
 <path fill="#331d37" d="M221 94h11l-5 6Z"/><circle cx="213" cy="80" r="3"/><circle cx="241" cy="80" r="3"/>
 <path fill="#ffb434" d="M0 145Q115 177 320 120V180H0"/>`],
 animacion3d:['#6751b1','#c0a2fa','#ffccaa',`<defs><radialGradient id="robot" cx=".28" cy=".16" r=".9"><stop stop-color="white"/><stop offset=".62" stop-color="#eae8ff"/><stop offset="1" stop-color="#8383b5"/></radialGradient></defs>
 <circle cx="55" cy="68" r="34" fill="url(#robot)" opacity=".35"/><ellipse cx="198" cy="157" rx="84" ry="10" fill="#5e3981" opacity=".55"/>
 <g fill="url(#robot)" transform="rotate(9 200 86)"><rect x="164" y="85" width="76" height="70" rx="34"/><rect x="131" y="22" width="146" height="96" rx="42"/>
 <rect x="137" y="39" width="117" height="65" rx="32" fill="#24254d"/><path fill="none" stroke="#70fff6" stroke-linecap="round" stroke-width="8" d="M170 65v12M216 65v12"/>
 <path stroke="#70fff6" stroke-width="3" fill="none" d="M186 82q7 9 14 0"/><circle cx="153" cy="134" r="16"/><circle cx="250" cy="130" r="16"/></g>
 <path fill="#258571" d="M89 141Q56 134 51 105Q85 105 89 141Q94 111 122 110Q121 134 89 141"/><path fill="#db6238" d="M67 137h46l-7 24H74Z"/>`],
 documental:['#081834','#3477ab','#fab483',`<defs><radialGradient id="planeta" cx=".8" cy=".15" r=".8"><stop stop-color="#ffdb8c"/><stop offset=".45" stop-color="#ea7654"/><stop offset="1" stop-color="#261e4c"/></radialGradient></defs>
 ${Array.from({length:48},(_,i)=>`<circle fill="white" cx="${(i*83)%320}" cy="${i*i*7%145}" r="${i%5===0?1.2:.6}"/>`).join('')}
 <circle cx="206" cy="74" r="53" fill="url(#planeta)"/><path d="M152 66C-12 152 405 33 256 51" fill="none" stroke="#fff1c7" stroke-width="7" opacity=".7"/>
 <path fill="#111d39" d="M0 112L94 145 173 138 255 154 320 124V180H0Z"/><path fill="#070f23" d="M0 166L96 158 175 170 320 139V180H0Z"/>`]
}
export function ilustracion(id,icon){
 const [a,b,c,figuras]=dibujos[id]
 return `<div class="muestra ilustrada"><svg viewBox="0 0 320 180" aria-hidden="true"><defs><linearGradient id="cielo-${id}" x2="0" y2="100%"><stop stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="320" height="180" fill="url(#cielo-${id})"/>${figuras}</svg>
 <button type="button" class="ver-clip" aria-label="Animar ilustración">${icon('play',19)}</button><div class="pie-clip"><span>Ilustración animada</span></div></div>`
}
