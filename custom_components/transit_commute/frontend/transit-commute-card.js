var Kt=Object.defineProperty;var Gt=Object.getOwnPropertyDescriptor;var R=(s,t,e,i)=>{for(var r=i>1?void 0:i?Gt(t,e):t,n=s.length-1,o;n>=0;n--)(o=s[n])&&(r=(i?o(t,e,r):o(r))||r);return i&&r&&Kt(t,e,r),r};var J=globalThis,q=J.ShadowRoot&&(J.ShadyCSS===void 0||J.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,et=Symbol(),bt=new WeakMap,O=class{constructor(t,e,i){if(this._$cssResult$=!0,i!==et)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(q&&t===void 0){let i=e!==void 0&&e.length===1;i&&(t=bt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),i&&bt.set(e,t))}return t}toString(){return this.cssText}},E=s=>new O(typeof s=="string"?s:s+"",void 0,et),st=(s,...t)=>{let e=s.length===1?s[0]:t.reduce((i,r,n)=>i+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+s[n+1],s[0]);return new O(e,s,et)},xt=(s,t)=>{if(q)s.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let i=document.createElement("style"),r=J.litNonce;r!==void 0&&i.setAttribute("nonce",r),i.textContent=e.cssText,s.appendChild(i)}},it=q?s=>s:s=>s instanceof CSSStyleSheet?(t=>{let e="";for(let i of t.cssRules)e+=i.cssText;return E(e)})(s):s;var{is:Yt,defineProperty:Zt,getOwnPropertyDescriptor:Qt,getOwnPropertyNames:Xt,getOwnPropertySymbols:te,getPrototypeOf:ee}=Object,F=globalThis,At=F.trustedTypes,se=At?At.emptyScript:"",ie=F.reactiveElementPolyfillSupport,P=(s,t)=>s,N={toAttribute(s,t){switch(t){case Boolean:s=s?se:null;break;case Object:case Array:s=s==null?s:JSON.stringify(s)}return s},fromAttribute(s,t){let e=s;switch(t){case Boolean:e=s!==null;break;case Number:e=s===null?null:Number(s);break;case Object:case Array:try{e=JSON.parse(s)}catch{e=null}}return e}},W=(s,t)=>!Yt(s,t),St={attribute:!0,type:String,converter:N,reflect:!1,useDefault:!1,hasChanged:W};Symbol.metadata??=Symbol("metadata"),F.litPropertyMetadata??=new WeakMap;var _=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=St){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let i=Symbol(),r=this.getPropertyDescriptor(t,i,e);r!==void 0&&Zt(this.prototype,t,r)}}static getPropertyDescriptor(t,e,i){let{get:r,set:n}=Qt(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:r,set(o){let c=r?.call(this);n?.call(this,o),this.requestUpdate(t,c,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??St}static _$Ei(){if(this.hasOwnProperty(P("elementProperties")))return;let t=ee(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(P("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(P("properties"))){let e=this.properties,i=[...Xt(e),...te(e)];for(let r of i)this.createProperty(r,e[r])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[i,r]of e)this.elementProperties.set(i,r)}this._$Eh=new Map;for(let[e,i]of this.elementProperties){let r=this._$Eu(e,i);r!==void 0&&this._$Eh.set(r,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let i=new Set(t.flat(1/0).reverse());for(let r of i)e.unshift(it(r))}else t!==void 0&&e.push(it(t));return e}static _$Eu(t,e){let i=e.attribute;return i===!1?void 0:typeof i=="string"?i:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let i of e.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return xt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,i){this._$AK(t,i)}_$ET(t,e){let i=this.constructor.elementProperties.get(t),r=this.constructor._$Eu(t,i);if(r!==void 0&&i.reflect===!0){let n=(i.converter?.toAttribute!==void 0?i.converter:N).toAttribute(e,i.type);this._$Em=t,n==null?this.removeAttribute(r):this.setAttribute(r,n),this._$Em=null}}_$AK(t,e){let i=this.constructor,r=i._$Eh.get(t);if(r!==void 0&&this._$Em!==r){let n=i.getPropertyOptions(r),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:N;this._$Em=r;let c=o.fromAttribute(e,n.type);this[r]=c??this._$Ej?.get(r)??c,this._$Em=null}}requestUpdate(t,e,i,r=!1,n){if(t!==void 0){let o=this.constructor;if(r===!1&&(n=this[t]),i??=o.getPropertyOptions(t),!((i.hasChanged??W)(n,e)||i.useDefault&&i.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,i))))return;this.C(t,e,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:i,reflect:r,wrapped:n},o){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),n!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||i||(e=void 0),this._$AL.set(t,e)),r===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,n]of this._$Ep)this[r]=n;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[r,n]of i){let{wrapped:o}=n,c=this[r];o!==!0||this._$AL.has(r)||c===void 0||this.C(r,void 0,n,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(e)):this._$EM()}catch(i){throw t=!1,this._$EM(),i}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};_.elementStyles=[],_.shadowRootOptions={mode:"open"},_[P("elementProperties")]=new Map,_[P("finalized")]=new Map,ie?.({ReactiveElement:_}),(F.reactiveElementVersions??=[]).push("2.1.2");var dt=globalThis,wt=s=>s,V=dt.trustedTypes,Ct=V?V.createPolicy("lit-html",{createHTML:s=>s}):void 0,Ot="$lit$",$=`lit$${Math.random().toFixed(9).slice(2)}$`,Pt="?"+$,re=`<${Pt}>`,w=document,M=()=>w.createComment(""),U=s=>s===null||typeof s!="object"&&typeof s!="function",pt=Array.isArray,ne=s=>pt(s)||typeof s?.[Symbol.iterator]=="function",rt=`[ 	
\f\r]`,L=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Et=/-->/g,kt=/>/g,A=RegExp(`>|${rt}(?:([^\\s"'>=/]+)(${rt}*=${rt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Dt=/'/g,Tt=/"/g,Nt=/^(?:script|style|textarea|title)$/i,ut=s=>(t,...e)=>({_$litType$:s,strings:t,values:e}),l=ut(1),Ne=ut(2),Le=ut(3),C=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),Rt=new WeakMap,S=w.createTreeWalker(w,129);function Lt(s,t){if(!pt(s)||!s.hasOwnProperty("raw"))throw Error("invalid template strings array");return Ct!==void 0?Ct.createHTML(t):t}var oe=(s,t)=>{let e=s.length-1,i=[],r,n=t===2?"<svg>":t===3?"<math>":"",o=L;for(let c=0;c<e;c++){let a=s[c],h,p,u=-1,g=0;for(;g<a.length&&(o.lastIndex=g,p=o.exec(a),p!==null);)g=o.lastIndex,o===L?p[1]==="!--"?o=Et:p[1]!==void 0?o=kt:p[2]!==void 0?(Nt.test(p[2])&&(r=RegExp("</"+p[2],"g")),o=A):p[3]!==void 0&&(o=A):o===A?p[0]===">"?(o=r??L,u=-1):p[1]===void 0?u=-2:(u=o.lastIndex-p[2].length,h=p[1],o=p[3]===void 0?A:p[3]==='"'?Tt:Dt):o===Tt||o===Dt?o=A:o===Et||o===kt?o=L:(o=A,r=void 0);let y=o===A&&s[c+1].startsWith("/>")?" ":"";n+=o===L?a+re:u>=0?(i.push(h),a.slice(0,u)+Ot+a.slice(u)+$+y):a+$+(u===-2?c:y)}return[Lt(s,n+(s[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),i]},H=class s{constructor({strings:t,_$litType$:e},i){let r;this.parts=[];let n=0,o=0,c=t.length-1,a=this.parts,[h,p]=oe(t,e);if(this.el=s.createElement(h,i),S.currentNode=this.el.content,e===2||e===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(r=S.nextNode())!==null&&a.length<c;){if(r.nodeType===1){if(r.hasAttributes())for(let u of r.getAttributeNames())if(u.endsWith(Ot)){let g=p[o++],y=r.getAttribute(u).split($),z=/([.?@])?(.*)/.exec(g);a.push({type:1,index:n,name:z[2],strings:y,ctor:z[1]==="."?ot:z[1]==="?"?at:z[1]==="@"?lt:D}),r.removeAttribute(u)}else u.startsWith($)&&(a.push({type:6,index:n}),r.removeAttribute(u));if(Nt.test(r.tagName)){let u=r.textContent.split($),g=u.length-1;if(g>0){r.textContent=V?V.emptyScript:"";for(let y=0;y<g;y++)r.append(u[y],M()),S.nextNode(),a.push({type:2,index:++n});r.append(u[g],M())}}}else if(r.nodeType===8)if(r.data===Pt)a.push({type:2,index:n});else{let u=-1;for(;(u=r.data.indexOf($,u+1))!==-1;)a.push({type:7,index:n}),u+=$.length-1}n++}}static createElement(t,e){let i=w.createElement("template");return i.innerHTML=t,i}};function k(s,t,e=s,i){if(t===C)return t;let r=i!==void 0?e._$Co?.[i]:e._$Cl,n=U(t)?void 0:t._$litDirective$;return r?.constructor!==n&&(r?._$AO?.(!1),n===void 0?r=void 0:(r=new n(s),r._$AT(s,e,i)),i!==void 0?(e._$Co??=[])[i]=r:e._$Cl=r),r!==void 0&&(t=k(s,r._$AS(s,t.values),r,i)),t}var nt=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:i}=this._$AD,r=(t?.creationScope??w).importNode(e,!0);S.currentNode=r;let n=S.nextNode(),o=0,c=0,a=i[0];for(;a!==void 0;){if(o===a.index){let h;a.type===2?h=new I(n,n.nextSibling,this,t):a.type===1?h=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(h=new ct(n,this,t)),this._$AV.push(h),a=i[++c]}o!==a?.index&&(n=S.nextNode(),o++)}return S.currentNode=w,r}p(t){let e=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(t,i,e),e+=i.strings.length-2):i._$AI(t[e])),e++}},I=class s{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,i,r){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=i,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=k(this,t,e),U(t)?t===d||t==null||t===""?(this._$AH!==d&&this._$AR(),this._$AH=d):t!==this._$AH&&t!==C&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):ne(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==d&&U(this._$AH)?this._$AA.nextSibling.data=t:this.T(w.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:i}=t,r=typeof i=="number"?this._$AC(t):(i.el===void 0&&(i.el=H.createElement(Lt(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===r)this._$AH.p(e);else{let n=new nt(r,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(t){let e=Rt.get(t.strings);return e===void 0&&Rt.set(t.strings,e=new H(t)),e}k(t){pt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,i,r=0;for(let n of t)r===e.length?e.push(i=new s(this.O(M()),this.O(M()),this,this.options)):i=e[r],i._$AI(n),r++;r<e.length&&(this._$AR(i&&i._$AB.nextSibling,r),e.length=r)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let i=wt(t).nextSibling;wt(t).remove(),t=i}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},D=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,i,r,n){this.type=1,this._$AH=d,this._$AN=void 0,this.element=t,this.name=e,this._$AM=r,this.options=n,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=d}_$AI(t,e=this,i,r){let n=this.strings,o=!1;if(n===void 0)t=k(this,t,e,0),o=!U(t)||t!==this._$AH&&t!==C,o&&(this._$AH=t);else{let c=t,a,h;for(t=n[0],a=0;a<n.length-1;a++)h=k(this,c[i+a],e,a),h===C&&(h=this._$AH[a]),o||=!U(h)||h!==this._$AH[a],h===d?t=d:t!==d&&(t+=(h??"")+n[a+1]),this._$AH[a]=h}o&&!r&&this.j(t)}j(t){t===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},ot=class extends D{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===d?void 0:t}},at=class extends D{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==d)}},lt=class extends D{constructor(t,e,i,r,n){super(t,e,i,r,n),this.type=5}_$AI(t,e=this){if((t=k(this,t,e,0)??d)===C)return;let i=this._$AH,r=t===d&&i!==d||t.capture!==i.capture||t.once!==i.once||t.passive!==i.passive,n=t!==d&&(i===d||r);r&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},ct=class{constructor(t,e,i){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(t){k(this,t)}};var ae=dt.litHtmlPolyfillSupport;ae?.(H,I),(dt.litHtmlVersions??=[]).push("3.3.3");var Mt=(s,t,e)=>{let i=e?.renderBefore??t,r=i._$litPart$;if(r===void 0){let n=e?.renderBefore??null;i._$litPart$=r=new I(t.insertBefore(M(),n),n,void 0,e??{})}return r._$AI(s),r};var ht=globalThis,v=class extends _{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Mt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return C}};v._$litElement$=!0,v.finalized=!0,ht.litElementHydrateSupport?.({LitElement:v});var le=ht.litElementPolyfillSupport;le?.({LitElement:v});(ht.litElementVersions??=[]).push("4.2.2");var ce={attribute:!0,type:String,converter:N,reflect:!1,hasChanged:W},de=(s=ce,t,e)=>{let{kind:i,metadata:r}=e,n=globalThis.litPropertyMetadata.get(r);if(n===void 0&&globalThis.litPropertyMetadata.set(r,n=new Map),i==="setter"&&((s=Object.create(s)).wrapped=!0),n.set(e.name,s),i==="accessor"){let{name:o}=e;return{set(c){let a=t.get.call(this);t.set.call(this,c),this.requestUpdate(o,a,s,!0,c)},init(c){return c!==void 0&&this.C(o,void 0,s,c),c}}}if(i==="setter"){let{name:o}=e;return function(c){let a=this[o];t.call(this,c),this.requestUpdate(o,a,s,!0,c)}}throw Error("Unsupported decorator location: "+i)};function K(s){return(t,e)=>typeof e=="object"?de(s,t,e):((i,r,n)=>{let o=r.hasOwnProperty(n);return r.constructor.createProperty(n,i),o?Object.getOwnPropertyDescriptor(r,n):void 0})(s,t,e)}function G(s){return K({...s,state:!0,attribute:!1})}var m={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f"},Ut=st`
  :host {
    display: block;
    color: var(--primary-text-color);
  }
  ha-card {
    background: var(--card-background-color);
    padding: 16px;
  }
  .attribution {
    color: var(--secondary-text-color);
    font-size: 11px;
    margin-top: 12px;
  }
  .title {
    font-weight: 500;
    font-size: 16px;
  }
  .message {
    color: var(--secondary-text-color);
    margin-top: 8px;
  }
  .chip {
    display: inline-block;
    color: #fff;
    border-radius: 12px;
    padding: 2px 10px;
    font-size: 12px;
    margin: 4px 4px 4px 0;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .leave-main {
    font-size: 22px;
    font-weight: 500;
    margin-top: 8px;
  }
  .sub {
    color: var(--secondary-text-color);
    font-size: 12px;
  }
  .option-main {
    margin-top: 8px;
  }
  .option-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row .headsign {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .platform,
  .occupancy {
    font-size: 12px;
    opacity: 0.7;
  }
  .badge {
    display: inline-block;
    color: #fff;
    border-radius: 4px;
    padding: 1px 6px;
    font-size: 12px;
    font-weight: 500;
    margin-right: 4px;
  }
  .live-dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${E(m.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${E(m.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${E(m.orange)};
    font-size: 13px;
  }
  .strip {
    display: flex;
    height: 14px;
    margin-top: 10px;
    border-radius: 4px;
    overflow: hidden;
    box-sizing: border-box;
  }
  .seg {
    min-width: 2px;
    box-sizing: border-box;
  }
  .leg-row {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .struck {
    text-decoration: line-through;
  }
`;var f={title:"Transit Commute",loading:"Loading\u2026",attribution:"Data: Transport for NSW, CC BY 4.0",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour"},mt={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var pe={on_time:{label:"On time",color:m.teal},cancelled:{label:"Cancelled",color:m.red},disrupted:{label:"Disrupted",color:m.orange},scheduled_only:{label:"Scheduled",color:m.grey},no_service:{label:"No service",color:m.grey},inactive:{label:"Inactive",color:m.grey}};function Z(s,t){return s==="late"?{label:`Late +${t??0} min`,color:m.red}:pe[s]??{label:String(s??""),color:m.grey}}function Q(s){return!s||!Object.prototype.hasOwnProperty.call(mt,s)?null:mt[s]}var Ht={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function X(s){return s&&Ht[s]||Ht.other}function It(s){let t=s?.trim().split(/\s+/)[0];return t||null}var gt=s=>s instanceof Date?s:new Date(s);function B(s,t){let e=gt(s).getTime()-t.getTime();return Number.isFinite(e)?Math.max(0,Math.floor(e/6e4)):0}function Bt(s){return s.locale?.time_zone==="server"?s.config?.time_zone:void 0}function b(s,t){let e={hour:"2-digit",minute:"2-digit"};t.locale?.time_format==="12"?e.hour12=!0:t.locale?.time_format==="24"&&(e.hour12=!1);let i=Bt(t);return i&&(e.timeZone=i),new Intl.DateTimeFormat(t.locale?.language,e).format(gt(s))}function ft(s,t){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...t?{timeZone:t}:{}}).format(s)}function ue(s){let[t,e,i]=s.split("-").map(Number);return new Date(Date.UTC(t,e-1,i+1)).toISOString().slice(0,10)}function jt(s,t,e){let i=gt(s),r=Bt(e),n=b(i,e),o=ft(i,r);return o===ft(t,r)?`today ${n}`:o===ue(ft(t,r))?`tomorrow ${n}`:`${new Intl.DateTimeFormat(e.locale?.language,{weekday:"short",...r?{timeZone:r}:{}}).format(i)} ${n}`}function T(s){return s?l`<span class="live-dot" aria-label=${f.live}></span>`:l`<span class="scheduled">${f.scheduled}</span>`}function yt(s){return(s?.legs??[]).some(t=>t&&t.mode!=="walk"&&t.is_cancelled===!0)}function j(s,t,e=!1){let i=It(t);return i?l`<span class="badge ${e?"struck":""}" style="background:${X(s)}">${i}</span>`:d}function _t(s){let t=(s??[]).filter(e=>e&&e.mode!=="walk").map(e=>j(e.mode,e.line,!!e.is_cancelled));return l`${t}`}function $t(s,t,e){return yt(s)?l`<div class="option-row cancelled">
      ${_t(s.legs)}
      ${s.departure?l`<span class="struck">dep ${b(s.departure,e)}</span>`:d}
      <span class="cancelled-label" style="color:${m.red}">${f.cancelled}</span>
    </div>`:l`<div class="option-row">
    ${_t(s.legs)}
    ${s.departure?l`<span>dep ${b(s.departure,e)}</span>`:d}
    ${s.departure?l`<span>${B(s.departure,t)} min</span>`:d}
    ${T(!!s.is_realtime)}
  </div>`}function he(s,t,e){return l`<div class="message">
    ${s.next_active?`${f.next} ${jt(s.next_active,t,e)}`:f.noUpcoming}
  </div>`}function me(s,t){if(!s.leave_by)return d;let e=B(s.leave_by,t),i=s.walk_source==="location"?l`<div class="sub">${f.fromLocation}</div>`:d,r=e<1?l`<span class="leave-num" style="color:${m.red}">${f.run}</span>`:l`${f.leaveIn} <span class="leave-num" style=${e<3?`color:${m.orange}`:""}>${e}</span> min`;return l`<div class="leave-main">${r}</div>${i}`}function fe(s,t){let e=yt(s);return l`<div class="option-main">
    ${_t(s.legs)}
    <span class=${e?"struck":""}>
      dep ${s.departure?b(s.departure,t):"\u2014"} → arr
      ${s.arrival?b(s.arrival,t):"\u2014"}
    </span>
    ${e?l`<span class="cancelled-label" style="color:${m.red}">${f.cancelled}</span>`:T(!!s.is_realtime)}
  </div>`}function ge(s){let t=(s.alerts??[]).find(i=>i?.counts);if(!t)return d;let e=s.impact_minutes!=null?l` +${s.impact_minutes} min`:d;return l`<div class="disruption">${t.title}${e}</div>`}function vt(s,t,e){return s.active===!1?he(s,t,e):l`<div class="message">${f.noServices}</div>`}function zt(s,t,e){let i=Z(s.status,s.delay_minutes),r=l`<div class="header">
    <span class="title">${s.name}</span>
    <span class="chip" style="background:${i.color}">${i.label}</span>
  </div>`,n=(s.options??[]).filter(Boolean);return s.active===!1||n.length===0?l`${r}${vt(s,t,e)}`:l`${r}${yt(n[0])?d:me(s,t)}${fe(n[0],e)}
    ${n.slice(1,3).map(o=>$t(o,t,e))}
    ${ge(s)}`}function _e(s){let t=s?.trim();return t?/^[A-Za-z]{2,}\b/.test(t)?t:`Platform ${t}`:null}function ye(s,t){let e=s.is_cancelled===!0,i=_e(s.platform),r=Q(s.occupancy),n=s.estimated??s.planned,o=n?B(n,t):null;return l`<div class="board-row">
    ${j(s.mode,s.line,e)}
    <span class="headsign ${e?"struck":""}">${s.headsign??""}</span>
    ${i?l`<span class="platform">${i}</span>`:d}
    ${e?l`<span class="cancelled-label" style="color:${m.red}">${f.cancelled}</span>`:l`${o!=null?l`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:d}
        ${T(!!s.is_realtime)}
        ${r?l`<span class="occupancy">${r}</span>`:d}`}
  </div>`}function $e(s){let t=Number(s);return Number.isFinite(t)&&t>=1?Math.min(20,Math.floor(t)):8}function Jt(s,t,e,i){let r=l`<div class="header"><span class="title">${s.stop?.name||s.name}</span></div>`,n=(s.departures??[]).filter(Boolean).slice(0,$e(i));return n.length===0?l`${r}<div class="message">${f.noDepartures}</div>`:l`${r}${n.map(o=>ye(o,t))}`}var Ft=s=>{if(!s)return null;let t=new Date(s).getTime();return Number.isNaN(t)?null:t},qt=s=>Ft(s.departure_estimated??s.departure_planned),ve=s=>Ft(s.arrival_estimated??s.arrival_planned);function be(s,t){let e=(s?.legs??[]).filter(Boolean),i=[];return e.forEach((r,n)=>{let o=qt(r),c=ve(r),a=o!=null&&c!=null?Math.max(0,(c-o)/6e4):0;i.push({kind:"leg",mode:r.mode,line:r.line??null,minutes:a,risky:!1});let h=e[n+1];if(!h)return;let p=qt(h);if(c==null||p==null)return;let u=(p-c)/6e4;u<=0||i.push({kind:"gap",mode:"",line:null,minutes:u,risky:r.mode!=="walk"&&h.mode!=="walk"&&u<t})}),i}function xe(s,t){let e=`flex-grow:${t};flex-basis:0;`;return s.kind==="gap"?e+(s.risky?`background:${m.red};`:"background:transparent;"):s.mode==="walk"?e+`background:${m.grey};border:1px dashed ${m.navy};`:e+`background:${X(s.mode)};`}function Ae(s,t){let e=be(s,t),i=e.reduce((r,n)=>r+n.minutes,0);return l`<div class="strip">
    ${e.map(r=>{let n=i>0?r.minutes:1,o=r.kind==="gap"?`seg gap${r.risky?" risky":""}`:`seg${r.mode==="walk"?" walk":""}`;return l`<div class=${o} style=${xe(r,n)}></div>`})}
  </div>`}function Se(s,t){let e=s.departure_estimated??s.departure_planned,i=s.arrival_estimated??s.arrival_planned,r=o=>o?b(o,t):"\u2014",n=Q(s.occupancy);return l`<div class="leg-row">
    ${j(s.mode,s.line,!!s.is_cancelled)}
    <span class=${s.is_cancelled?"struck":""}>
      ${s.origin?.name??""} ${r(e)} → ${s.destination?.name??""} ${r(i)}
    </span>
    ${s.is_cancelled?l`<span class="cancelled-label" style="color:${m.red}">${f.cancelled}</span>`:l`${T(!!s.is_realtime)}${n?l`<span class="occupancy">${n}</span>`:d}`}
  </div>`}function Wt(s,t,e){let i=Z(s.status,s.delay_minutes),r=l`<div class="header">
    <span class="title">${s.name}</span>
    <span class="chip" style="background:${i.color}">${i.label}</span>
  </div>`,n=(s.options??[]).filter(Boolean);if(s.active===!1||n.length===0)return l`${r}${vt(s,t,e)}`;let o=n[0],c=(o.legs??[]).filter(a=>a&&a.mode!=="walk");return l`${r}${Ae(o,s.min_transfer_minutes??0)}
    ${c.map(a=>Se(a,e))}
    ${n.slice(1,3).map(a=>$t(a,t,e))}`}function Vt(s){let t=s.find(r=>r.active);if(t)return t;let e=r=>{let n=r.next_active?Date.parse(r.next_active):NaN;return Number.isNaN(n)?1/0:n},i=null;for(let r of s)(i===null||e(r)<e(i))&&(i=r);return i}var tt=class{constructor(t,e,i,r){this._fetch=t;this._intervalMs=e;this._onData=i;this._onError=r;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let t=await this._fetch();this._running&&this._onData(t)}catch(t){this._running&&this._onError(t)}finally{this._inFlight=!1}}}};var we=2e4,Ce=3e4,Ee=15e3,ke={leave_by:3,journey:4,board:4,map:6},x=class extends v{constructor(){super(...arguments);this._subs={};this._now=new Date;this._pollers=new Map;this._onVisibility=()=>{document.visibilityState==="visible"&&(this._now=new Date,this._tickStart())}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(e){e.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let e=this._config;return e?e.layout==="board"?e.board?[e.board]:[]:[...new Set(e.journeys??[])].slice(0,2):[]}_patch(e,i){let r=this._subs[e]??{error:!1,removed:!1};this._subs={...this._subs,[e]:{...r,...i}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let e=this._config.layout==="board"?Ce:we;this._now=new Date,this._tickStart(),document.addEventListener("visibilitychange",this._onVisibility);for(let i of this._ids()){let r=new tt(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:i}),e,n=>this._patch(i,{data:n,error:!1,removed:!1}),n=>{n?.code==="not_found"?(this._patch(i,{removed:!0,error:!1}),r.stop()):this._patch(i,{error:!0})});this._pollers.set(i,r),r.start()}}_tickStart(){this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=setInterval(()=>{document.visibilityState==="visible"&&(this._now=new Date)},Ee)}_stopPolling(){document.removeEventListener("visibilitychange",this._onVisibility);for(let e of this._pollers.values())e.stop();this._pollers.clear(),this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=void 0}setConfig(e){let i=e?.layout??"leave_by";if(i==="board"){if(!e.board)throw new Error(f.chooseBoard)}else if(!e?.journeys||e.journeys.length===0)throw new Error(f.chooseJourney);this._config={...e,layout:i},this._subs={},this.isConnected&&this._startPolling()}getCardSize(){return ke[this._config?.layout??"leave_by"]??3}static async getStubConfig(e){let i=[];try{i=(await e.callWS({type:"transit_commute/list"}))?.items??[]}catch{i=[]}let r=i.find(o=>o.type==="journey"),n=[];if(r){n.push(r.subentry_id);let o=r.pair_id?i.find(c=>c.type==="journey"&&c.pair_id===r.pair_id&&c!==r):void 0;o&&n.push(o.subentry_id)}return{layout:"leave_by",journeys:n}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_renderJourney(e,i,r){return this._config?.layout==="journey"?Wt(e,i,r):zt(e,i,r)}_renderBoard(e,i,r){return Jt(e,i,r,this._config?.max_departures??8)}_body(){let e=this._config,i=this._ids(),r=i.map(p=>this._subs[p]).filter(p=>!!p),n=r.filter(p=>!p.removed);if(i.length>0&&r.length===i.length&&n.length===0)return l`<div class="message">${f.removed}</div>`;let o=n.some(p=>p.error),c=o?l`<span class="chip" style="background:${m.grey}">${f.connectionLost}</span>`:d,a=this.hass,h;try{if(a)if(e.layout==="board"){let p=n[0]?.data;p&&p.type==="board"&&(h=this._renderBoard(p,this._now,a))}else{let p=n.map(g=>g.data).filter(g=>!!g&&g.type==="journey"),u=Vt(p);u&&(h=this._renderJourney(u,this._now,a))}}catch{h=void 0}if(!h){let p=o?f.unreachable:f.loading;return l`<div class="title">${f.title}</div><div class="message">${p}</div>`}return l`${c}${h}`}render(){return this._config?l`<ha-card>${this._body()}
      <div class="attribution">${f.attribution}</div></ha-card>`:d}};x.styles=Ut,R([K({attribute:!1})],x.prototype,"hass",2),R([G()],x.prototype,"_config",2),R([G()],x.prototype,"_subs",2),R([G()],x.prototype,"_now",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",x);window.customCards=window.customCards||[];window.customCards.some(s=>s.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{x as TransitCommuteCard};
