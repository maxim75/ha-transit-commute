var we=Object.defineProperty;var Ee=Object.getOwnPropertyDescriptor;var B=(e,t,r,n)=>{for(var s=n>1?void 0:n?Ee(t,r):t,i=e.length-1,o;i>=0;i--)(o=e[i])&&(s=(n?o(t,r,s):o(s))||s);return n&&s&&we(t,r,s),s};var ot=globalThis,at=ot.ShadowRoot&&(ot.ShadyCSS===void 0||ot.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,$t=Symbol(),Ft=new WeakMap,W=class{constructor(t,r,n){if(this._$cssResult$=!0,n!==$t)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=r}get styleSheet(){let t=this.o,r=this.t;if(at&&t===void 0){let n=r!==void 0&&r.length===1;n&&(t=Ft.get(r)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),n&&Ft.set(r,t))}return t}toString(){return this.cssText}},J=e=>new W(typeof e=="string"?e:e+"",void 0,$t),_t=(e,...t)=>{let r=e.length===1?e[0]:t.reduce((n,s,i)=>n+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+e[i+1],e[0]);return new W(r,e,$t)},Vt=(e,t)=>{if(at)e.adoptedStyleSheets=t.map(r=>r instanceof CSSStyleSheet?r:r.styleSheet);else for(let r of t){let n=document.createElement("style"),s=ot.litNonce;s!==void 0&&n.setAttribute("nonce",s),n.textContent=r.cssText,e.appendChild(n)}},vt=at?e=>e:e=>e instanceof CSSStyleSheet?(t=>{let r="";for(let n of t.cssRules)r+=n.cssText;return J(r)})(e):e;var{is:ke,defineProperty:Ce,getOwnPropertyDescriptor:Re,getOwnPropertyNames:De,getOwnPropertySymbols:Te,getPrototypeOf:Le}=Object,lt=globalThis,qt=lt.trustedTypes,Oe=qt?qt.emptyScript:"",Me=lt.reactiveElementPolyfillSupport,Y=(e,t)=>e,G={toAttribute(e,t){switch(t){case Boolean:e=e?Oe:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let r=e;switch(t){case Boolean:r=e!==null;break;case Number:r=e===null?null:Number(e);break;case Object:case Array:try{r=JSON.parse(e)}catch{r=null}}return r}},ct=(e,t)=>!ke(e,t),Wt={attribute:!0,type:String,converter:G,reflect:!1,useDefault:!1,hasChanged:ct};Symbol.metadata??=Symbol("metadata"),lt.litPropertyMetadata??=new WeakMap;var C=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,r=Wt){if(r.state&&(r.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((r=Object.create(r)).wrapped=!0),this.elementProperties.set(t,r),!r.noAccessor){let n=Symbol(),s=this.getPropertyDescriptor(t,n,r);s!==void 0&&Ce(this.prototype,t,s)}}static getPropertyDescriptor(t,r,n){let{get:s,set:i}=Re(this.prototype,t)??{get(){return this[r]},set(o){this[r]=o}};return{get:s,set(o){let a=s?.call(this);i?.call(this,o),this.requestUpdate(t,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Wt}static _$Ei(){if(this.hasOwnProperty(Y("elementProperties")))return;let t=Le(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(Y("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Y("properties"))){let r=this.properties,n=[...De(r),...Te(r)];for(let s of n)this.createProperty(s,r[s])}let t=this[Symbol.metadata];if(t!==null){let r=litPropertyMetadata.get(t);if(r!==void 0)for(let[n,s]of r)this.elementProperties.set(n,s)}this._$Eh=new Map;for(let[r,n]of this.elementProperties){let s=this._$Eu(r,n);s!==void 0&&this._$Eh.set(s,r)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let r=[];if(Array.isArray(t)){let n=new Set(t.flat(1/0).reverse());for(let s of n)r.unshift(vt(s))}else t!==void 0&&r.push(vt(t));return r}static _$Eu(t,r){let n=r.attribute;return n===!1?void 0:typeof n=="string"?n:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,r=this.constructor.elementProperties;for(let n of r.keys())this.hasOwnProperty(n)&&(t.set(n,this[n]),delete this[n]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Vt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,r,n){this._$AK(t,n)}_$ET(t,r){let n=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,n);if(s!==void 0&&n.reflect===!0){let i=(n.converter?.toAttribute!==void 0?n.converter:G).toAttribute(r,n.type);this._$Em=t,i==null?this.removeAttribute(s):this.setAttribute(s,i),this._$Em=null}}_$AK(t,r){let n=this.constructor,s=n._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let i=n.getPropertyOptions(s),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:G;this._$Em=s;let a=o.fromAttribute(r,i.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(t,r,n,s=!1,i){if(t!==void 0){let o=this.constructor;if(s===!1&&(i=this[t]),n??=o.getPropertyOptions(t),!((n.hasChanged??ct)(i,r)||n.useDefault&&n.reflect&&i===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,n))))return;this.C(t,r,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,r,{useDefault:n,reflect:s,wrapped:i},o){n&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??r??this[t]),i!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||n||(r=void 0),this._$AL.set(t,r)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(r){Promise.reject(r)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,i]of this._$Ep)this[s]=i;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[s,i]of n){let{wrapped:o}=i,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,i,a)}}let t=!1,r=this._$AL;try{t=this.shouldUpdate(r),t?(this.willUpdate(r),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(r)):this._$EM()}catch(n){throw t=!1,this._$EM(),n}t&&this._$AE(r)}willUpdate(t){}_$AE(t){this._$EO?.forEach(r=>r.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(r=>this._$ET(r,this[r])),this._$EM()}updated(t){}firstUpdated(t){}};C.elementStyles=[],C.shadowRootOptions={mode:"open"},C[Y("elementProperties")]=new Map,C[Y("finalized")]=new Map,Me?.({ReactiveElement:C}),(lt.reactiveElementVersions??=[]).push("2.1.2");var kt=globalThis,Yt=e=>e,pt=kt.trustedTypes,Gt=pt?pt.createPolicy("lit-html",{createHTML:e=>e}):void 0,ee="$lit$",D=`lit$${Math.random().toFixed(9).slice(2)}$`,re="?"+D,Pe=`<${re}>`,M=document,K=()=>M.createComment(""),Z=e=>e===null||typeof e!="object"&&typeof e!="function",Ct=Array.isArray,Ne=e=>Ct(e)||typeof e?.[Symbol.iterator]=="function",bt=`[ 	
\f\r]`,X=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Xt=/-->/g,Kt=/>/g,L=RegExp(`>|${bt}(?:([^\\s"'>=/]+)(${bt}*=${bt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Zt=/'/g,Qt=/"/g,ne=/^(?:script|style|textarea|title)$/i,Rt=e=>(t,...r)=>({_$litType$:e,strings:t,values:r}),c=Rt(1),A=Rt(2),_r=Rt(3),P=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),te=new WeakMap,O=M.createTreeWalker(M,129);function se(e,t){if(!Ct(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return Gt!==void 0?Gt.createHTML(t):t}var He=(e,t)=>{let r=e.length-1,n=[],s,i=t===2?"<svg>":t===3?"<math>":"",o=X;for(let a=0;a<r;a++){let l=e[a],m,u,d=-1,y=0;for(;y<l.length&&(o.lastIndex=y,u=o.exec(l),u!==null);)y=o.lastIndex,o===X?u[1]==="!--"?o=Xt:u[1]!==void 0?o=Kt:u[2]!==void 0?(ne.test(u[2])&&(s=RegExp("</"+u[2],"g")),o=L):u[3]!==void 0&&(o=L):o===L?u[0]===">"?(o=s??X,d=-1):u[1]===void 0?d=-2:(d=o.lastIndex-u[2].length,m=u[1],o=u[3]===void 0?L:u[3]==='"'?Qt:Zt):o===Qt||o===Zt?o=L:o===Xt||o===Kt?o=X:(o=L,s=void 0);let $=o===L&&e[a+1].startsWith("/>")?" ":"";i+=o===X?l+Pe:d>=0?(n.push(m),l.slice(0,d)+ee+l.slice(d)+D+$):l+D+(d===-2?a:$)}return[se(e,i+(e[r]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),n]},Q=class e{constructor({strings:t,_$litType$:r},n){let s;this.parts=[];let i=0,o=0,a=t.length-1,l=this.parts,[m,u]=He(t,r);if(this.el=e.createElement(m,n),O.currentNode=this.el.content,r===2||r===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(s=O.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let d of s.getAttributeNames())if(d.endsWith(ee)){let y=u[o++],$=s.getAttribute(d).split(D),b=/([.?@])?(.*)/.exec(y);l.push({type:1,index:i,name:b[2],strings:$,ctor:b[1]==="."?At:b[1]==="?"?St:b[1]==="@"?wt:F}),s.removeAttribute(d)}else d.startsWith(D)&&(l.push({type:6,index:i}),s.removeAttribute(d));if(ne.test(s.tagName)){let d=s.textContent.split(D),y=d.length-1;if(y>0){s.textContent=pt?pt.emptyScript:"";for(let $=0;$<y;$++)s.append(d[$],K()),O.nextNode(),l.push({type:2,index:++i});s.append(d[y],K())}}}else if(s.nodeType===8)if(s.data===re)l.push({type:2,index:i});else{let d=-1;for(;(d=s.data.indexOf(D,d+1))!==-1;)l.push({type:7,index:i}),d+=D.length-1}i++}}static createElement(t,r){let n=M.createElement("template");return n.innerHTML=t,n}};function z(e,t,r=e,n){if(t===P)return t;let s=n!==void 0?r._$Co?.[n]:r._$Cl,i=Z(t)?void 0:t._$litDirective$;return s?.constructor!==i&&(s?._$AO?.(!1),i===void 0?s=void 0:(s=new i(e),s._$AT(e,r,n)),n!==void 0?(r._$Co??=[])[n]=s:r._$Cl=s),s!==void 0&&(t=z(e,s._$AS(e,t.values),s,n)),t}var xt=class{constructor(t,r){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=r}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:r},parts:n}=this._$AD,s=(t?.creationScope??M).importNode(r,!0);O.currentNode=s;let i=O.nextNode(),o=0,a=0,l=n[0];for(;l!==void 0;){if(o===l.index){let m;l.type===2?m=new tt(i,i.nextSibling,this,t):l.type===1?m=new l.ctor(i,l.name,l.strings,this,t):l.type===6&&(m=new Et(i,this,t)),this._$AV.push(m),l=n[++a]}o!==l?.index&&(i=O.nextNode(),o++)}return O.currentNode=M,s}p(t){let r=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(t,n,r),r+=n.strings.length-2):n._$AI(t[r])),r++}},tt=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,r,n,s){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=t,this._$AB=r,this._$AM=n,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,r=this._$AM;return r!==void 0&&t?.nodeType===11&&(t=r.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,r=this){t=z(this,t,r),Z(t)?t===p||t==null||t===""?(this._$AH!==p&&this._$AR(),this._$AH=p):t!==this._$AH&&t!==P&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Ne(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==p&&Z(this._$AH)?this._$AA.nextSibling.data=t:this.T(M.createTextNode(t)),this._$AH=t}$(t){let{values:r,_$litType$:n}=t,s=typeof n=="number"?this._$AC(t):(n.el===void 0&&(n.el=Q.createElement(se(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===s)this._$AH.p(r);else{let i=new xt(s,this),o=i.u(this.options);i.p(r),this.T(o),this._$AH=i}}_$AC(t){let r=te.get(t.strings);return r===void 0&&te.set(t.strings,r=new Q(t)),r}k(t){Ct(this._$AH)||(this._$AH=[],this._$AR());let r=this._$AH,n,s=0;for(let i of t)s===r.length?r.push(n=new e(this.O(K()),this.O(K()),this,this.options)):n=r[s],n._$AI(i),s++;s<r.length&&(this._$AR(n&&n._$AB.nextSibling,s),r.length=s)}_$AR(t=this._$AA.nextSibling,r){for(this._$AP?.(!1,!0,r);t!==this._$AB;){let n=Yt(t).nextSibling;Yt(t).remove(),t=n}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},F=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,r,n,s,i){this.type=1,this._$AH=p,this._$AN=void 0,this.element=t,this.name=r,this._$AM=s,this.options=i,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=p}_$AI(t,r=this,n,s){let i=this.strings,o=!1;if(i===void 0)t=z(this,t,r,0),o=!Z(t)||t!==this._$AH&&t!==P,o&&(this._$AH=t);else{let a=t,l,m;for(t=i[0],l=0;l<i.length-1;l++)m=z(this,a[n+l],r,l),m===P&&(m=this._$AH[l]),o||=!Z(m)||m!==this._$AH[l],m===p?t=p:t!==p&&(t+=(m??"")+i[l+1]),this._$AH[l]=m}o&&!s&&this.j(t)}j(t){t===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},At=class extends F{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===p?void 0:t}},St=class extends F{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==p)}},wt=class extends F{constructor(t,r,n,s,i){super(t,r,n,s,i),this.type=5}_$AI(t,r=this){if((t=z(this,t,r,0)??p)===P)return;let n=this._$AH,s=t===p&&n!==p||t.capture!==n.capture||t.once!==n.once||t.passive!==n.passive,i=t!==p&&(n===p||s);s&&this.element.removeEventListener(this.name,this,n),i&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Et=class{constructor(t,r,n){this.element=t,this.type=6,this._$AN=void 0,this._$AM=r,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(t){z(this,t)}};var Ue=kt.litHtmlPolyfillSupport;Ue?.(Q,tt),(kt.litHtmlVersions??=[]).push("3.3.3");var ie=(e,t,r)=>{let n=r?.renderBefore??t,s=n._$litPart$;if(s===void 0){let i=r?.renderBefore??null;n._$litPart$=s=new tt(t.insertBefore(K(),i),i,void 0,r??{})}return s._$AI(e),s};var Dt=globalThis,T=class extends C{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let r=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ie(r,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return P}};T._$litElement$=!0,T.finalized=!0,Dt.litElementHydrateSupport?.({LitElement:T});var Ie=Dt.litElementPolyfillSupport;Ie?.({LitElement:T});(Dt.litElementVersions??=[]).push("4.2.2");var je={attribute:!0,type:String,converter:G,reflect:!1,hasChanged:ct},Be=(e=je,t,r)=>{let{kind:n,metadata:s}=r,i=globalThis.litPropertyMetadata.get(s);if(i===void 0&&globalThis.litPropertyMetadata.set(s,i=new Map),n==="setter"&&((e=Object.create(e)).wrapped=!0),i.set(r.name,e),n==="accessor"){let{name:o}=r;return{set(a){let l=t.get.call(this);t.set.call(this,a),this.requestUpdate(o,l,e,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,e,a),a}}}if(n==="setter"){let{name:o}=r;return function(a){let l=this[o];t.call(this,a),this.requestUpdate(o,l,e,!0,a)}}throw Error("Unsupported decorator location: "+n)};function ut(e){return(t,r)=>typeof r=="object"?Be(e,t,r):((n,s,i)=>{let o=s.hasOwnProperty(i);return s.constructor.createProperty(i,n),o?Object.getOwnPropertyDescriptor(s,i):void 0})(e,t,r)}function et(e){return ut({...e,state:!0,attribute:!1})}var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f"},oe=_t`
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
    background: ${J(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${J(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${J(f.orange)};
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
  .map-tap,
  .journey-tap {
    cursor: pointer;
  }
  .view-toggle-row {
    display: flex;
    justify-content: flex-end;
  }
  .view-toggle {
    background: none;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    color: var(--primary-text-color);
    font-size: 11px;
    padding: 2px 8px;
    cursor: pointer;
  }
  svg.route {
    display: block;
    margin-top: 8px;
  }
  .gps-chip {
    display: inline-block;
    font-size: 12px;
    margin-top: 4px;
  }
  .struck {
    text-decoration: line-through;
  }
`;var h={title:"Transit Commute",loading:"Loading\u2026",attribution:"Data: Transport for NSW, CC BY 4.0",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",liveFrom:"Live position shows from 30 min before departure",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map"},Tt={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var Je={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function le(e,t){return e==="late"?{label:`Late +${t??0} min`,color:f.red}:Je[e]??{label:String(e??""),color:f.grey}}function ht(e){return!e||!Object.prototype.hasOwnProperty.call(Tt,e)?null:Tt[e]}var ae={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function mt(e){return e&&ae[e]||ae.other}function ce(e){let t=e?.trim().split(/\s+/)[0];return t||null}var ft=e=>e instanceof Date?e:new Date(e);function N(e,t){let r=ft(e).getTime()-t.getTime();return Number.isFinite(r)?Math.max(0,Math.floor(r/6e4)):0}function pe(e,t){let r=t.getTime()-ft(e).getTime();return Number.isFinite(r)?Math.max(0,Math.floor(r/1e3)):0}function ue(e){return e.locale?.time_zone==="server"?e.config?.time_zone:void 0}function S(e,t){let r={hour:"2-digit",minute:"2-digit"};t.locale?.time_format==="12"?r.hour12=!0:t.locale?.time_format==="24"&&(r.hour12=!1);let n=ue(t);return n&&(r.timeZone=n),new Intl.DateTimeFormat(t.locale?.language,r).format(ft(e))}function Lt(e,t){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...t?{timeZone:t}:{}}).format(e)}function ze(e){let[t,r,n]=e.split("-").map(Number);return new Date(Date.UTC(t,r-1,n+1)).toISOString().slice(0,10)}function de(e,t,r){let n=ft(e),s=ue(r),i=S(n,r),o=Lt(n,s);return o===Lt(t,s)?`today ${i}`:o===ze(Lt(t,s))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(r.locale?.language,{weekday:"short",...s?{timeZone:s}:{}}).format(n)} ${i}`}function V(e){return e?c`<span class="live-dot" aria-label=${h.live}></span>`:c`<span class="scheduled">${h.scheduled}</span>`}function rt(e){let t=le(e.status,e.delay_minutes);return c`<div class="header">
    <span class="title">${e.name}</span>
    <span class="chip" style="background:${t.color}">${t.label}</span>
  </div>`}function Mt(e){return(e?.legs??[]).some(t=>t&&t.mode!=="walk"&&t.is_cancelled===!0)}function nt(e,t,r=!1){let n=ce(t);return n?c`<span class="badge ${r?"struck":""}" style="background:${mt(e)}">${n}</span>`:p}function Ot(e){let t=(e??[]).filter(r=>r&&r.mode!=="walk").map(r=>nt(r.mode,r.line,!!r.is_cancelled));return c`${t}`}function Pt(e,t,r){return Mt(e)?c`<div class="option-row cancelled">
      ${Ot(e.legs)}
      ${e.departure?c`<span class="struck">dep ${S(e.departure,r)}</span>`:p}
      <span class="cancelled-label" style="color:${f.red}">${h.cancelled}</span>
    </div>`:c`<div class="option-row">
    ${Ot(e.legs)}
    ${e.departure?c`<span>dep ${S(e.departure,r)}</span>`:p}
    ${e.departure?c`<span>${N(e.departure,t)} min</span>`:p}
    ${V(!!e.is_realtime)}
  </div>`}function Nt(e,t,r){return c`<div class="message">
    ${e.next_active?`${h.next} ${de(e.next_active,t,r)}`:h.noUpcoming}
  </div>`}function Fe(e,t){if(!e.leave_by)return p;let r=N(e.leave_by,t),n=e.walk_source==="location"?c`<div class="sub">${h.fromLocation}</div>`:p,s=r<1?c`<span class="leave-num" style="color:${f.red}">${h.run}</span>`:c`${h.leaveIn} <span class="leave-num" style=${r<3?`color:${f.orange}`:""}>${r}</span> min`;return c`<div class="leave-main">${s}</div>${n}`}function Ve(e,t){let r=Mt(e);return c`<div class="option-main">
    ${Ot(e.legs)}
    <span class=${r?"struck":""}>
      dep ${e.departure?S(e.departure,t):"\u2014"} → arr
      ${e.arrival?S(e.arrival,t):"\u2014"}
    </span>
    ${r?c`<span class="cancelled-label" style="color:${f.red}">${h.cancelled}</span>`:V(!!e.is_realtime)}
  </div>`}function qe(e){let t=(e.alerts??[]).find(n=>n?.counts);if(!t)return p;let r=e.impact_minutes!=null?c` +${e.impact_minutes} min`:p;return c`<div class="disruption">${t.title}${r}</div>`}function st(e,t,r){return e.active===!1?Nt(e,t,r):c`<div class="message">${h.noServices}</div>`}function he(e,t,r){let n=rt(e),s=(e.options??[]).filter(Boolean);return e.active===!1||s.length===0?c`${n}${st(e,t,r)}`:c`${n}${Mt(s[0])?p:Fe(e,t)}${Ve(s[0],r)}
    ${s.slice(1,3).map(i=>Pt(i,t,r))}
    ${qe(e)}`}function We(e){let t=e?.trim();return t?/^[A-Za-z]{2,}\b/.test(t)?t:`Platform ${t}`:null}function Ye(e,t){let r=e.is_cancelled===!0,n=We(e.platform),s=ht(e.occupancy),i=e.estimated??e.planned,o=i?N(i,t):null;return c`<div class="board-row">
    ${nt(e.mode,e.line,r)}
    <span class="headsign ${r?"struck":""}">${e.headsign??""}</span>
    ${n?c`<span class="platform">${n}</span>`:p}
    ${r?c`<span class="cancelled-label" style="color:${f.red}">${h.cancelled}</span>`:c`${o!=null?c`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:p}
        ${V(!!e.is_realtime)}
        ${s?c`<span class="occupancy">${s}</span>`:p}`}
  </div>`}function Ge(e){let t=Number(e);return Number.isFinite(t)&&t>=1?Math.min(20,Math.floor(t)):8}function me(e,t,r,n){let s=c`<div class="header"><span class="title">${e.stop?.name||e.name}</span></div>`,i=(e.departures??[]).filter(Boolean).slice(0,Ge(n));return i.length===0?c`${s}<div class="message">${h.noDepartures}</div>`:c`${s}${i.map(o=>Ye(o,t))}`}var ge=e=>{if(!e)return null;let t=new Date(e).getTime();return Number.isNaN(t)?null:t},fe=e=>ge(e.departure_estimated??e.departure_planned),Xe=e=>ge(e.arrival_estimated??e.arrival_planned);function Ke(e,t){let r=(e?.legs??[]).filter(Boolean),n=[];return r.forEach((s,i)=>{let o=fe(s),a=Xe(s),l=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;n.push({kind:"leg",mode:s.mode,line:s.line??null,minutes:l,risky:!1});let m=r[i+1];if(!m)return;let u=fe(m);if(a==null||u==null)return;let d=(u-a)/6e4;d<=0||n.push({kind:"gap",mode:"",line:null,minutes:d,risky:s.mode!=="walk"&&m.mode!=="walk"&&d<t})}),n}function Ze(e,t){let r=`flex-grow:${t};flex-basis:0;`;return e.kind==="gap"?r+(e.risky?`background:${f.red};`:"background:transparent;"):e.mode==="walk"?r+`background:${f.grey};border:1px dashed ${f.navy};`:r+`background:${mt(e.mode)};`}function Qe(e,t){let r=Ke(e,t),n=r.reduce((s,i)=>s+i.minutes,0);return c`<div class="strip">
    ${r.map(s=>{let i=n>0?s.minutes:1,o=s.kind==="gap"?`seg gap${s.risky?" risky":""}`:`seg${s.mode==="walk"?" walk":""}`;return c`<div class=${o} style=${Ze(s,i)}></div>`})}
  </div>`}function tr(e,t){let r=e.departure_estimated??e.departure_planned,n=e.arrival_estimated??e.arrival_planned,s=o=>o?S(o,t):"\u2014",i=ht(e.occupancy);return c`<div class="leg-row">
    ${nt(e.mode,e.line,!!e.is_cancelled)}
    <span class=${e.is_cancelled?"struck":""}>
      ${e.origin?.name??""} ${s(r)} → ${e.destination?.name??""} ${s(n)}
    </span>
    ${e.is_cancelled?c`<span class="cancelled-label" style="color:${f.red}">${h.cancelled}</span>`:c`${V(!!e.is_realtime)}${i?c`<span class="occupancy">${i}</span>`:p}`}
  </div>`}function Ht(e,t,r){let n=rt(e),s=(e.options??[]).filter(Boolean);if(e.active===!1||s.length===0)return c`${n}${st(e,t,r)}`;let i=s[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return c`${n}${Qe(i,e.min_transfer_minutes??0)}
    ${o.map(a=>tr(a,r))}
    ${s.slice(1,3).map(a=>Pt(a,t,r))}`}var ye=Math.PI/180,Ut=e=>Array.isArray(e)&&Number.isFinite(e[0])&&Number.isFinite(e[1]);function $e(e,t,r,n){let s=(e??[]).filter(Ut),i=t/2,o=r/2;if(s.length===0)return()=>[i,o];let a=s.reduce((v,w)=>v+w[0],0)/s.length,l=Math.cos(a*ye),m=v=>v*l,u=v=>-v,d=1/0,y=-1/0,$=1/0,b=-1/0;for(let[v,w]of s)d=Math.min(d,m(w)),y=Math.max(y,m(w)),$=Math.min($,u(v)),b=Math.max(b,u(v));let E=y-d,q=b-$,it=Math.max(0,t-2*n),H=Math.max(0,r-2*n),k=[];if(E>0&&k.push(it/E),q>0&&k.push(H/q),k.length===0)return()=>[i,o];let U=Math.min(...k),zt=n+(it-E*U)/2,yt=n+(H-q*U)/2;return(v,w)=>!Number.isFinite(v)||!Number.isFinite(w)?[i,o]:[zt+(m(w)-d)*U,yt+(u(v)-$)*U]}function It(e,t){let r=e??[];if(!Ut(t))return 0;let n=Math.cos(t[0]*ye),s=0,i=1/0;return r.forEach((o,a)=>{if(!Ut(o))return;let l=o[0]-t[0],m=(o[1]-t[1])*n,u=m*m+l*l;u<i&&(i=u,s=a)}),s}function _e(e,t,r){let n=Math.max(0,(e?.length??0)-1),s=a=>Math.min(n,Math.max(0,Math.round(a))),i=s(Number.isFinite(r)?r:0);if(t==null||!Number.isFinite(t))return{travelled:null,approach:null,rest:[0,n]};let o=s(t);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,n]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),n]}}var Jt=320,ve=180,er=16,rr="5 4",nr=60,sr=180,_=e=>typeof e=="number"&&Number.isFinite(e);function ir(e,t,r){let n=e.tracking;if(n?.boarded)return n.arrival?`${h.onBoard} \xB7 ${h.arrive} ${S(n.arrival,r)}`:h.onBoard;let s=(e.options??[]).find(a=>a?.departure),i=n?.departure??s?.departure??null;if(!i)return null;let o=n&&_(n.stops_away)?` \xB7 ${n.stops_away} ${h.stopsAway}`:"";return`${N(i,t)} min${o}`}function or(e,t,r){let n=ir(e,t,r);return n?c`<div class="answer leave-main">${n}</div>`:st(e,t,r)}var jt=e=>c`<div class="message map-note">${e}</div>`;function Bt(e,t,r,n,s,i,o){if(!t)return p;let a=e.slice(t[0],t[1]+1);return a.length<2?p:A`<polyline class=${r} points=${a.map(l=>l.join(",")).join(" ")}
    fill="none" stroke=${n} stroke-width=${s} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?rr:p}
    opacity=${o??p}></polyline>`}function ar(e,t,r){if(!e.updated||!Number.isFinite(new Date(e.updated).getTime()))return{chip:p,stale:!1};let n=pe(e.updated,t);return n>=sr?{chip:c`<span class="gps-chip" style="color:${f.red}">${h.lastSeen} ${S(e.updated,r)}</span>`,stale:!0}:n>=nr?{chip:c`<span class="gps-chip" style="color:${f.grey}">${h.gps} ${Math.floor(n/60)} ${h.minAgo}</span>`,stale:!1}:{chip:c`<span class="gps-chip" style="color:var(--primary-text-color)">${h.gps} ${n} ${h.secAgo}</span>`,stale:!1}}function lr([e,t],r,n){let s=_(r)?A`<polygon class="bus-arrow" points="${e},${t-11} ${e-3.5},${t-6} ${e+3.5},${t-6}"
        fill=${f.red} transform="rotate(${r} ${e} ${t})"></polygon>`:p,i=n?A`<circle class="bus hollow" cx=${e} cy=${t} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:A`<circle class="bus" cx=${e} cy=${t} r="5" fill=${f.red}></circle>`;return A`${s}${i}`}function cr(e){return Math.min(Jt-30,Math.max(30,e))}function be(e,t,r){let n=rt(e);if(e.active===!1)return c`${n}${Nt(e,t,r)}`;let s=or(e,t,r);if(!(e.capabilities??[]).includes("vehicle_positions"))return c`${n}${s}${jt(h.liveUnavailable)}`;let i=e.geometry,o=(Array.isArray(i?.points)?i.points:[]).filter(g=>Array.isArray(g)&&_(g[0])&&_(g[1]));if(!i||o.length<2)return c`${n}${s}${jt(h.routeUnavailable)}`;let a=e.tracking??null,l=a?.vehicle&&_(a.vehicle.latitude)&&_(a.vehicle.longitude)?a.vehicle:null,m=(Array.isArray(a?.others)?a.others:[]).filter(g=>!!g&&_(g.latitude)&&_(g.longitude)),u=[...o,...l?[[l.latitude,l.longitude]]:[],...m.map(g=>[g.latitude,g.longitude])],d=$e(u,Jt,ve,er),y=o.map(([g,x])=>d(g,x)),$=(Array.isArray(i.stops)?i.stops:[]).filter(Boolean),b=_(i.origin_index)?i.origin_index:-1,E=$[b],q=E&&_(E.latitude)&&_(E.longitude)?It(o,[E.latitude,E.longitude]):0,it=l?It(o,[l.latitude,l.longitude]):null,H=_e(o,it,q),k=!!i.approximate,U=$.map((g,x)=>{if(!_(g.latitude)||!_(g.longitude))return p;let[I,j]=d(g.latitude,g.longitude);return x===b?A`<rect class="origin-stop" x=${I-3.5} y=${j-3.5} width="7" height="7" fill=${f.orange}></rect>`:A`<circle class="stop" cx=${I} cy=${j} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.navy} stroke-width="1.2"></circle>`}),yt=[...new Set([0,b,$.length-1])].filter(g=>g>=0&&g<$.length).map(g=>{let x=$[g];if(!_(x.latitude)||!_(x.longitude))return p;let[I,j]=d(x.latitude,x.longitude);return A`<text class="stop-label" x=${cr(I)} y=${j>24?j-7:j+14}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${x.name??""}</text>`}),v=m.map(g=>{let[x,I]=d(g.latitude,g.longitude);return A`<circle class="other-bus" cx=${x} cy=${I} r="3.5" fill=${f.grey}></circle>`}),w=l?ar(l,t,r):{chip:p,stale:!1},Ae=l?lr(d(l.latitude,l.longitude),l.bearing??null,w.stale):p,Se=k?A`<text class="approx-label" x=${Jt-4} y=${ve-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${h.approximate}</text>`:p;return c`${n}${s}
    <svg class="route" viewBox="0 0 320 180" width="100%" role="img" aria-label=${e.name??""}>
      ${Bt(y,H.travelled,"travelled",f.navy,2,k,.3)}
      ${Bt(y,H.rest,"rest",f.navy,2,k)}
      ${Bt(y,H.approach,"approach",f.orange,4,k)}
      ${U}${yt}${v}${Ae}${Se}
    </svg>
    ${l?w.chip:jt(h.liveFrom)}`}function xe(e){let t=e.find(s=>s.active);if(t)return t;let r=s=>{let i=s.next_active?Date.parse(s.next_active):NaN;return Number.isNaN(i)?1/0:i},n=null;for(let s of e)(n===null||r(s)<r(n))&&(n=s);return n}var gt=class{constructor(t,r,n,s){this._fetch=t;this._intervalMs=r;this._onData=n;this._onError=s;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let t=await this._fetch();this._running&&this._onData(t)}catch(t){this._running&&this._onError(t)}finally{this._inFlight=!1}}}};var pr=2e4,ur=3e4,dr=15e3,hr={leave_by:3,journey:4,board:4,map:6},R=class extends T{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._onVisibility=()=>{document.visibilityState==="visible"&&(this._now=new Date,this._tickStart())};this._toggleMap=()=>{this._showJourney=!this._showJourney}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(r){r.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let r=this._config;return r?r.layout==="board"?r.board?[r.board]:[]:[...new Set(r.journeys??[])].slice(0,2):[]}_patch(r,n){let s=this._subs[r]??{error:!1,removed:!1};this._subs={...this._subs,[r]:{...s,...n}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let r=this._config.layout==="board"?ur:pr;this._now=new Date,this._tickStart(),document.addEventListener("visibilitychange",this._onVisibility);for(let n of this._ids()){let s=new gt(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:n}),r,i=>this._patch(n,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(n,{removed:!0,error:!1}),s.stop()):this._patch(n,{error:!0})});this._pollers.set(n,s),s.start()}}_tickStart(){this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=setInterval(()=>{document.visibilityState==="visible"&&(this._now=new Date)},dr)}_stopPolling(){document.removeEventListener("visibilitychange",this._onVisibility);for(let r of this._pollers.values())r.stop();this._pollers.clear(),this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=void 0}setConfig(r){let n=r?.layout??"leave_by";if(n==="board"){if(!r.board)throw new Error(h.chooseBoard)}else if(!r?.journeys||r.journeys.length===0)throw new Error(h.chooseJourney);this._config={...r,layout:n},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return hr[this._config?.layout??"leave_by"]??3}static async getStubConfig(r){let n=[];try{n=(await r.callWS({type:"transit_commute/list"}))?.items??[]}catch{n=[]}let s=n.find(o=>o.type==="journey"),i=[];if(s){i.push(s.subentry_id);let o=s.pair_id?n.find(a=>a.type==="journey"&&a.pair_id===s.pair_id&&a!==s):void 0;o&&i.push(o.subentry_id)}return{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_tappable(r,n,s){return c`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${n}</button>
      </div>
      <div class=${r} @click=${this._toggleMap}>${s}</div>`}_renderJourney(r,n,s){switch(this._config?.layout){case"journey":return Ht(r,n,s);case"map":return this._showJourney?this._tappable("journey-tap",h.showMap,Ht(r,n,s)):this._tappable("map-tap",h.showJourney,be(r,n,s));default:return he(r,n,s)}}_renderBoard(r,n,s){return me(r,n,s,this._config?.max_departures??8)}_body(){let r=this._config,n=this._ids(),s=n.map(u=>this._subs[u]).filter(u=>!!u),i=s.filter(u=>!u.removed);if(n.length>0&&s.length===n.length&&i.length===0)return c`<div class="message">${h.removed}</div>`;let o=i.some(u=>u.error),a=o?c`<span class="chip" style="background:${f.grey}">${h.connectionLost}</span>`:p,l=this.hass,m;try{if(l)if(r.layout==="board"){let u=i[0]?.data;u&&u.type==="board"&&(m=this._renderBoard(u,this._now,l))}else{let u=i.map(y=>y.data).filter(y=>!!y&&y.type==="journey"),d=xe(u);d&&(m=this._renderJourney(d,this._now,l))}}catch{m=void 0}if(!m){let u=o?h.unreachable:h.loading;return c`<div class="title">${h.title}</div><div class="message">${u}</div>`}return c`${a}${m}`}render(){return this._config?c`<ha-card>${this._body()}
      <div class="attribution">${h.attribution}</div></ha-card>`:p}};R.styles=oe,B([ut({attribute:!1})],R.prototype,"hass",2),B([et()],R.prototype,"_config",2),B([et()],R.prototype,"_subs",2),B([et()],R.prototype,"_now",2),B([et()],R.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",R);window.customCards=window.customCards||[];window.customCards.some(e=>e.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{R as TransitCommuteCard};
