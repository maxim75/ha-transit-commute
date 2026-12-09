var Ae=Object.defineProperty;var Se=Object.getOwnPropertyDescriptor;var j=(e,t,n,r)=>{for(var s=r>1?void 0:r?Se(t,n):t,i=e.length-1,o;i>=0;i--)(o=e[i])&&(s=(r?o(t,n,s):o(s))||s);return r&&s&&Ae(t,n,s),s};var at=globalThis,lt=at.ShadowRoot&&(at.ShadyCSS===void 0||at.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,_t=Symbol(),Ft=new WeakMap,W=class{constructor(t,n,r){if(this._$cssResult$=!0,r!==_t)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=n}get styleSheet(){let t=this.o,n=this.t;if(lt&&t===void 0){let r=n!==void 0&&n.length===1;r&&(t=Ft.get(n)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),r&&Ft.set(n,t))}return t}toString(){return this.cssText}},B=e=>new W(typeof e=="string"?e:e+"",void 0,_t),vt=(e,...t)=>{let n=e.length===1?e[0]:t.reduce((r,s,i)=>r+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+e[i+1],e[0]);return new W(n,e,_t)},qt=(e,t)=>{if(lt)e.adoptedStyleSheets=t.map(n=>n instanceof CSSStyleSheet?n:n.styleSheet);else for(let n of t){let r=document.createElement("style"),s=at.litNonce;s!==void 0&&r.setAttribute("nonce",s),r.textContent=n.cssText,e.appendChild(r)}},bt=lt?e=>e:e=>e instanceof CSSStyleSheet?(t=>{let n="";for(let r of t.cssRules)n+=r.cssText;return B(n)})(e):e;var{is:we,defineProperty:Ee,getOwnPropertyDescriptor:ke,getOwnPropertyNames:Ce,getOwnPropertySymbols:Re,getPrototypeOf:Te}=Object,ct=globalThis,Vt=ct.trustedTypes,De=Vt?Vt.emptyScript:"",Le=ct.reactiveElementPolyfillSupport,Y=(e,t)=>e,G={toAttribute(e,t){switch(t){case Boolean:e=e?De:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch{n=null}}return n}},pt=(e,t)=>!we(e,t),Wt={attribute:!0,type:String,converter:G,reflect:!1,useDefault:!1,hasChanged:pt};Symbol.metadata??=Symbol("metadata"),ct.litPropertyMetadata??=new WeakMap;var E=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,n=Wt){if(n.state&&(n.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((n=Object.create(n)).wrapped=!0),this.elementProperties.set(t,n),!n.noAccessor){let r=Symbol(),s=this.getPropertyDescriptor(t,r,n);s!==void 0&&Ee(this.prototype,t,s)}}static getPropertyDescriptor(t,n,r){let{get:s,set:i}=ke(this.prototype,t)??{get(){return this[n]},set(o){this[n]=o}};return{get:s,set(o){let a=s?.call(this);i?.call(this,o),this.requestUpdate(t,a,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Wt}static _$Ei(){if(this.hasOwnProperty(Y("elementProperties")))return;let t=Te(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(Y("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Y("properties"))){let n=this.properties,r=[...Ce(n),...Re(n)];for(let s of r)this.createProperty(s,n[s])}let t=this[Symbol.metadata];if(t!==null){let n=litPropertyMetadata.get(t);if(n!==void 0)for(let[r,s]of n)this.elementProperties.set(r,s)}this._$Eh=new Map;for(let[n,r]of this.elementProperties){let s=this._$Eu(n,r);s!==void 0&&this._$Eh.set(s,n)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let n=[];if(Array.isArray(t)){let r=new Set(t.flat(1/0).reverse());for(let s of r)n.unshift(bt(s))}else t!==void 0&&n.push(bt(t));return n}static _$Eu(t,n){let r=n.attribute;return r===!1?void 0:typeof r=="string"?r:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,n=this.constructor.elementProperties;for(let r of n.keys())this.hasOwnProperty(r)&&(t.set(r,this[r]),delete this[r]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return qt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,n,r){this._$AK(t,r)}_$ET(t,n){let r=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,r);if(s!==void 0&&r.reflect===!0){let i=(r.converter?.toAttribute!==void 0?r.converter:G).toAttribute(n,r.type);this._$Em=t,i==null?this.removeAttribute(s):this.setAttribute(s,i),this._$Em=null}}_$AK(t,n){let r=this.constructor,s=r._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let i=r.getPropertyOptions(s),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:G;this._$Em=s;let a=o.fromAttribute(n,i.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(t,n,r,s=!1,i){if(t!==void 0){let o=this.constructor;if(s===!1&&(i=this[t]),r??=o.getPropertyOptions(t),!((r.hasChanged??pt)(i,n)||r.useDefault&&r.reflect&&i===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,r))))return;this.C(t,n,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,n,{useDefault:r,reflect:s,wrapped:i},o){r&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??n??this[t]),i!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||r||(n=void 0),this._$AL.set(t,n)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(n){Promise.reject(n)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,i]of this._$Ep)this[s]=i;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[s,i]of r){let{wrapped:o}=i,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,i,a)}}let t=!1,n=this._$AL;try{t=this.shouldUpdate(n),t?(this.willUpdate(n),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(n)):this._$EM()}catch(r){throw t=!1,this._$EM(),r}t&&this._$AE(n)}willUpdate(t){}_$AE(t){this._$EO?.forEach(n=>n.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(n=>this._$ET(n,this[n])),this._$EM()}updated(t){}firstUpdated(t){}};E.elementStyles=[],E.shadowRootOptions={mode:"open"},E[Y("elementProperties")]=new Map,E[Y("finalized")]=new Map,Le?.({ReactiveElement:E}),(ct.reactiveElementVersions??=[]).push("2.1.2");var Ct=globalThis,Yt=e=>e,ut=Ct.trustedTypes,Gt=ut?ut.createPolicy("lit-html",{createHTML:e=>e}):void 0,ee="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,ne="?"+C,Oe=`<${ne}>`,M=document,K=()=>M.createComment(""),Z=e=>e===null||typeof e!="object"&&typeof e!="function",Rt=Array.isArray,Me=e=>Rt(e)||typeof e?.[Symbol.iterator]=="function",xt=`[ 	
\f\r]`,X=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Xt=/-->/g,Kt=/>/g,L=RegExp(`>|${xt}(?:([^\\s"'>=/]+)(${xt}*=${xt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Zt=/'/g,Qt=/"/g,re=/^(?:script|style|textarea|title)$/i,Tt=e=>(t,...n)=>({_$litType$:e,strings:t,values:n}),l=Tt(1),A=Tt(2),$n=Tt(3),P=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),te=new WeakMap,O=M.createTreeWalker(M,129);function se(e,t){if(!Rt(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return Gt!==void 0?Gt.createHTML(t):t}var Pe=(e,t)=>{let n=e.length-1,r=[],s,i=t===2?"<svg>":t===3?"<math>":"",o=X;for(let a=0;a<n;a++){let c=e[a],h,u,d=-1,y=0;for(;y<c.length&&(o.lastIndex=y,u=o.exec(c),u!==null);)y=o.lastIndex,o===X?u[1]==="!--"?o=Xt:u[1]!==void 0?o=Kt:u[2]!==void 0?(re.test(u[2])&&(s=RegExp("</"+u[2],"g")),o=L):u[3]!==void 0&&(o=L):o===L?u[0]===">"?(o=s??X,d=-1):u[1]===void 0?d=-2:(d=o.lastIndex-u[2].length,h=u[1],o=u[3]===void 0?L:u[3]==='"'?Qt:Zt):o===Qt||o===Zt?o=L:o===Xt||o===Kt?o=X:(o=L,s=void 0);let $=o===L&&e[a+1].startsWith("/>")?" ":"";i+=o===X?c+Oe:d>=0?(r.push(h),c.slice(0,d)+ee+c.slice(d)+C+$):c+C+(d===-2?a:$)}return[se(e,i+(e[n]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),r]},Q=class e{constructor({strings:t,_$litType$:n},r){let s;this.parts=[];let i=0,o=0,a=t.length-1,c=this.parts,[h,u]=Pe(t,n);if(this.el=e.createElement(h,r),O.currentNode=this.el.content,n===2||n===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(s=O.nextNode())!==null&&c.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let d of s.getAttributeNames())if(d.endsWith(ee)){let y=u[o++],$=s.getAttribute(d).split(C),_=/([.?@])?(.*)/.exec(y);c.push({type:1,index:i,name:_[2],strings:$,ctor:_[1]==="."?St:_[1]==="?"?wt:_[1]==="@"?Et:z}),s.removeAttribute(d)}else d.startsWith(C)&&(c.push({type:6,index:i}),s.removeAttribute(d));if(re.test(s.tagName)){let d=s.textContent.split(C),y=d.length-1;if(y>0){s.textContent=ut?ut.emptyScript:"";for(let $=0;$<y;$++)s.append(d[$],K()),O.nextNode(),c.push({type:2,index:++i});s.append(d[y],K())}}}else if(s.nodeType===8)if(s.data===ne)c.push({type:2,index:i});else{let d=-1;for(;(d=s.data.indexOf(C,d+1))!==-1;)c.push({type:7,index:i}),d+=C.length-1}i++}}static createElement(t,n){let r=M.createElement("template");return r.innerHTML=t,r}};function J(e,t,n=e,r){if(t===P)return t;let s=r!==void 0?n._$Co?.[r]:n._$Cl,i=Z(t)?void 0:t._$litDirective$;return s?.constructor!==i&&(s?._$AO?.(!1),i===void 0?s=void 0:(s=new i(e),s._$AT(e,n,r)),r!==void 0?(n._$Co??=[])[r]=s:n._$Cl=s),s!==void 0&&(t=J(e,s._$AS(e,t.values),s,r)),t}var At=class{constructor(t,n){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=n}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:n},parts:r}=this._$AD,s=(t?.creationScope??M).importNode(n,!0);O.currentNode=s;let i=O.nextNode(),o=0,a=0,c=r[0];for(;c!==void 0;){if(o===c.index){let h;c.type===2?h=new tt(i,i.nextSibling,this,t):c.type===1?h=new c.ctor(i,c.name,c.strings,this,t):c.type===6&&(h=new kt(i,this,t)),this._$AV.push(h),c=r[++a]}o!==c?.index&&(i=O.nextNode(),o++)}return O.currentNode=M,s}p(t){let n=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(t,r,n),n+=r.strings.length-2):r._$AI(t[n])),n++}},tt=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,n,r,s){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=t,this._$AB=n,this._$AM=r,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,n=this._$AM;return n!==void 0&&t?.nodeType===11&&(t=n.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,n=this){t=J(this,t,n),Z(t)?t===p||t==null||t===""?(this._$AH!==p&&this._$AR(),this._$AH=p):t!==this._$AH&&t!==P&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Me(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==p&&Z(this._$AH)?this._$AA.nextSibling.data=t:this.T(M.createTextNode(t)),this._$AH=t}$(t){let{values:n,_$litType$:r}=t,s=typeof r=="number"?this._$AC(t):(r.el===void 0&&(r.el=Q.createElement(se(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===s)this._$AH.p(n);else{let i=new At(s,this),o=i.u(this.options);i.p(n),this.T(o),this._$AH=i}}_$AC(t){let n=te.get(t.strings);return n===void 0&&te.set(t.strings,n=new Q(t)),n}k(t){Rt(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,s=0;for(let i of t)s===n.length?n.push(r=new e(this.O(K()),this.O(K()),this,this.options)):r=n[s],r._$AI(i),s++;s<n.length&&(this._$AR(r&&r._$AB.nextSibling,s),n.length=s)}_$AR(t=this._$AA.nextSibling,n){for(this._$AP?.(!1,!0,n);t!==this._$AB;){let r=Yt(t).nextSibling;Yt(t).remove(),t=r}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},z=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,n,r,s,i){this.type=1,this._$AH=p,this._$AN=void 0,this.element=t,this.name=n,this._$AM=s,this.options=i,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=p}_$AI(t,n=this,r,s){let i=this.strings,o=!1;if(i===void 0)t=J(this,t,n,0),o=!Z(t)||t!==this._$AH&&t!==P,o&&(this._$AH=t);else{let a=t,c,h;for(t=i[0],c=0;c<i.length-1;c++)h=J(this,a[r+c],n,c),h===P&&(h=this._$AH[c]),o||=!Z(h)||h!==this._$AH[c],h===p?t=p:t!==p&&(t+=(h??"")+i[c+1]),this._$AH[c]=h}o&&!s&&this.j(t)}j(t){t===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},St=class extends z{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===p?void 0:t}},wt=class extends z{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==p)}},Et=class extends z{constructor(t,n,r,s,i){super(t,n,r,s,i),this.type=5}_$AI(t,n=this){if((t=J(this,t,n,0)??p)===P)return;let r=this._$AH,s=t===p&&r!==p||t.capture!==r.capture||t.once!==r.once||t.passive!==r.passive,i=t!==p&&(r===p||s);s&&this.element.removeEventListener(this.name,this,r),i&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},kt=class{constructor(t,n,r){this.element=t,this.type=6,this._$AN=void 0,this._$AM=n,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(t){J(this,t)}};var Ne=Ct.litHtmlPolyfillSupport;Ne?.(Q,tt),(Ct.litHtmlVersions??=[]).push("3.3.3");var ie=(e,t,n)=>{let r=n?.renderBefore??t,s=r._$litPart$;if(s===void 0){let i=n?.renderBefore??null;r._$litPart$=s=new tt(t.insertBefore(K(),i),i,void 0,n??{})}return s._$AI(e),s};var Dt=globalThis,R=class extends E{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let n=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ie(n,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return P}};R._$litElement$=!0,R.finalized=!0,Dt.litElementHydrateSupport?.({LitElement:R});var He=Dt.litElementPolyfillSupport;He?.({LitElement:R});(Dt.litElementVersions??=[]).push("4.2.2");var Ue={attribute:!0,type:String,converter:G,reflect:!1,hasChanged:pt},Ie=(e=Ue,t,n)=>{let{kind:r,metadata:s}=n,i=globalThis.litPropertyMetadata.get(s);if(i===void 0&&globalThis.litPropertyMetadata.set(s,i=new Map),r==="setter"&&((e=Object.create(e)).wrapped=!0),i.set(n.name,e),r==="accessor"){let{name:o}=n;return{set(a){let c=t.get.call(this);t.set.call(this,a),this.requestUpdate(o,c,e,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,e,a),a}}}if(r==="setter"){let{name:o}=n;return function(a){let c=this[o];t.call(this,a),this.requestUpdate(o,c,e,!0,a)}}throw Error("Unsupported decorator location: "+r)};function dt(e){return(t,n)=>typeof n=="object"?Ie(e,t,n):((r,s,i)=>{let o=s.hasOwnProperty(i);return s.constructor.createProperty(i,r),o?Object.getOwnPropertyDescriptor(s,i):void 0})(e,t,n)}function et(e){return dt({...e,state:!0,attribute:!1})}var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f"},oe=vt`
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
    background: ${B(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${B(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${B(f.orange)};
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
    outline-offset: 2px;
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
`;var m={title:"Transit Commute",loading:"Loading\u2026",attribution:"Data: Transport for NSW, CC BY 4.0",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",liveFrom:"Live position shows from 30 min before departure",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map"},Lt={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var je={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function le(e,t){return e==="late"?{label:`Late +${t??0} min`,color:f.red}:je[e]??{label:String(e??""),color:f.grey}}function mt(e){return!e||!Object.prototype.hasOwnProperty.call(Lt,e)?null:Lt[e]}var ae={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function ft(e){return e&&ae[e]||ae.other}function ce(e){let t=e?.trim().split(/\s+/)[0];return t||null}var gt=e=>e instanceof Date?e:new Date(e);function N(e,t){let n=gt(e).getTime()-t.getTime();return Number.isFinite(n)?Math.max(0,Math.floor(n/6e4)):0}function pe(e,t){let n=t.getTime()-gt(e).getTime();return Number.isFinite(n)?Math.max(0,Math.floor(n/1e3)):0}function ue(e){return e.locale?.time_zone==="server"?e.config?.time_zone:void 0}function S(e,t){let n={hour:"2-digit",minute:"2-digit"};t.locale?.time_format==="12"?n.hour12=!0:t.locale?.time_format==="24"&&(n.hour12=!1);let r=ue(t);return r&&(n.timeZone=r),new Intl.DateTimeFormat(t.locale?.language,n).format(gt(e))}function Ot(e,t){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...t?{timeZone:t}:{}}).format(e)}function Be(e){let[t,n,r]=e.split("-").map(Number);return new Date(Date.UTC(t,n-1,r+1)).toISOString().slice(0,10)}function de(e,t,n){let r=gt(e),s=ue(n),i=S(r,n),o=Ot(r,s);return o===Ot(t,s)?`today ${i}`:o===Be(Ot(t,s))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(n.locale?.language,{weekday:"short",...s?{timeZone:s}:{}}).format(r)} ${i}`}function F(e){return e?l`<span class="live-dot" aria-label=${m.live}></span>`:l`<span class="scheduled">${m.scheduled}</span>`}function nt(e){let t=le(e.status,e.delay_minutes);return l`<div class="header">
    <span class="title">${e.name}</span>
    <span class="chip" style="background:${t.color}">${t.label}</span>
  </div>`}function Pt(e){return(e?.legs??[]).some(t=>t&&t.mode!=="walk"&&t.is_cancelled===!0)}function rt(e,t,n=!1){let r=ce(t);return r?l`<span class="badge ${n?"struck":""}" style="background:${ft(e)}">${r}</span>`:p}function Mt(e){let t=(e??[]).filter(n=>n&&n.mode!=="walk").map(n=>rt(n.mode,n.line,!!n.is_cancelled));return l`${t}`}function Nt(e,t,n){return Pt(e)?l`<div class="option-row cancelled">
      ${Mt(e.legs)}
      ${e.departure?l`<span class="struck">dep ${S(e.departure,n)}</span>`:p}
      <span class="cancelled-label" style="color:${f.red}">${m.cancelled}</span>
    </div>`:l`<div class="option-row">
    ${Mt(e.legs)}
    ${e.departure?l`<span>dep ${S(e.departure,n)}</span>`:p}
    ${e.departure?l`<span>${N(e.departure,t)} min</span>`:p}
    ${F(!!e.is_realtime)}
  </div>`}function Ht(e,t,n){return l`<div class="message">
    ${e.next_active?`${m.next} ${de(e.next_active,t,n)}`:m.noUpcoming}
  </div>`}function Je(e,t){if(!e.leave_by)return p;let n=N(e.leave_by,t),r=e.walk_source==="location"?l`<div class="sub">${m.fromLocation}</div>`:p,s=n<1?l`<span class="leave-num" style="color:${f.red}">${m.run}</span>`:l`${m.leaveIn} <span class="leave-num" style=${n<3?`color:${f.orange}`:""}>${n}</span> min`;return l`<div class="leave-main">${s}</div>${r}`}function ze(e,t){let n=Pt(e);return l`<div class="option-main">
    ${Mt(e.legs)}
    <span class=${n?"struck":""}>
      dep ${e.departure?S(e.departure,t):"\u2014"} → arr
      ${e.arrival?S(e.arrival,t):"\u2014"}
    </span>
    ${n?l`<span class="cancelled-label" style="color:${f.red}">${m.cancelled}</span>`:F(!!e.is_realtime)}
  </div>`}function Fe(e){let t=(e.alerts??[]).find(r=>r?.counts);if(!t)return p;let n=e.impact_minutes!=null?l` +${e.impact_minutes} min`:p;return l`<div class="disruption">${t.title}${n}</div>`}function st(e,t,n){return e.active===!1?Ht(e,t,n):l`<div class="message">${m.noServices}</div>`}function he(e,t,n){let r=nt(e),s=(e.options??[]).filter(Boolean);return e.active===!1||s.length===0?l`${r}${st(e,t,n)}`:l`${r}${Pt(s[0])?p:Je(e,t)}${ze(s[0],n)}
    ${s.slice(1,3).map(i=>Nt(i,t,n))}
    ${Fe(e)}`}function qe(e){let t=e?.trim();return t?/^[A-Za-z]{2,}\b/.test(t)?t:`Platform ${t}`:null}function Ve(e,t){let n=e.is_cancelled===!0,r=qe(e.platform),s=mt(e.occupancy),i=e.estimated??e.planned,o=i?N(i,t):null;return l`<div class="board-row">
    ${rt(e.mode,e.line,n)}
    <span class="headsign ${n?"struck":""}">${e.headsign??""}</span>
    ${r?l`<span class="platform">${r}</span>`:p}
    ${n?l`<span class="cancelled-label" style="color:${f.red}">${m.cancelled}</span>`:l`${o!=null?l`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:p}
        ${F(!!e.is_realtime)}
        ${s?l`<span class="occupancy">${s}</span>`:p}`}
  </div>`}function We(e){let t=Number(e);return Number.isFinite(t)&&t>=1?Math.min(20,Math.floor(t)):8}function me(e,t,n,r){let s=l`<div class="header"><span class="title">${e.stop?.name||e.name}</span></div>`,i=(e.departures??[]).filter(Boolean).slice(0,We(r));return i.length===0?l`${s}<div class="message">${m.noDepartures}</div>`:l`${s}${i.map(o=>Ve(o,t))}`}var ge=e=>{if(!e)return null;let t=new Date(e).getTime();return Number.isNaN(t)?null:t},fe=e=>ge(e.departure_estimated??e.departure_planned),Ye=e=>ge(e.arrival_estimated??e.arrival_planned);function Ge(e,t){let n=(e?.legs??[]).filter(Boolean),r=[];return n.forEach((s,i)=>{let o=fe(s),a=Ye(s),c=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;r.push({kind:"leg",mode:s.mode,line:s.line??null,minutes:c,risky:!1});let h=n[i+1];if(!h)return;let u=fe(h);if(a==null||u==null)return;let d=(u-a)/6e4;d<=0||r.push({kind:"gap",mode:"",line:null,minutes:d,risky:s.mode!=="walk"&&h.mode!=="walk"&&d<t})}),r}function Xe(e,t){let n=`flex-grow:${t};flex-basis:0;`;return e.kind==="gap"?n+(e.risky?`background:${f.red};`:"background:transparent;"):e.mode==="walk"?n+`background:${f.grey};border:1px dashed ${f.navy};`:n+`background:${ft(e.mode)};`}function Ke(e,t){let n=Ge(e,t),r=n.reduce((s,i)=>s+i.minutes,0);return l`<div class="strip">
    ${n.map(s=>{let i=r>0?s.minutes:1,o=s.kind==="gap"?`seg gap${s.risky?" risky":""}`:`seg${s.mode==="walk"?" walk":""}`;return l`<div class=${o} style=${Xe(s,i)}></div>`})}
  </div>`}function Ze(e,t){let n=e.departure_estimated??e.departure_planned,r=e.arrival_estimated??e.arrival_planned,s=o=>o?S(o,t):"\u2014",i=mt(e.occupancy);return l`<div class="leg-row">
    ${rt(e.mode,e.line,!!e.is_cancelled)}
    <span class=${e.is_cancelled?"struck":""}>
      ${e.origin?.name??""} ${s(n)} → ${e.destination?.name??""} ${s(r)}
    </span>
    ${e.is_cancelled?l`<span class="cancelled-label" style="color:${f.red}">${m.cancelled}</span>`:l`${F(!!e.is_realtime)}${i?l`<span class="occupancy">${i}</span>`:p}`}
  </div>`}function Ut(e,t,n){let r=nt(e),s=(e.options??[]).filter(Boolean);if(e.active===!1||s.length===0)return l`${r}${st(e,t,n)}`;let i=s[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return l`${r}${Ke(i,e.min_transfer_minutes??0)}
    ${o.map(a=>Ze(a,n))}
    ${s.slice(1,3).map(a=>Nt(a,t,n))}`}var ye=Math.PI/180,It=e=>Array.isArray(e)&&Number.isFinite(e[0])&&Number.isFinite(e[1]);function $e(e,t,n,r){let s=(e??[]).filter(It),i=t/2,o=n/2;if(s.length===0)return()=>[i,o];let a=s.reduce((b,w)=>b+w[0],0)/s.length,c=Math.cos(a*ye),h=b=>b*c,u=b=>-b,d=1/0,y=-1/0,$=1/0,_=-1/0;for(let[b,w]of s)d=Math.min(d,h(w)),y=Math.max(y,h(w)),$=Math.min($,u(b)),_=Math.max(_,u(b));let q=y-d,T=_-$,D=Math.max(0,t-2*r),it=Math.max(0,n-2*r),V=[];if(q>0&&V.push(D/q),T>0&&V.push(it/T),V.length===0)return()=>[i,o];let H=Math.min(...V),$t=r+(D-q*H)/2,ot=r+(it-T*H)/2;return(b,w)=>!Number.isFinite(b)||!Number.isFinite(w)?[i,o]:[$t+(h(w)-d)*H,ot+(u(b)-$)*H]}function jt(e,t){let n=e??[];if(!It(t))return 0;let r=Math.cos(t[0]*ye),s=0,i=1/0;return n.forEach((o,a)=>{if(!It(o))return;let c=o[0]-t[0],h=(o[1]-t[1])*r,u=h*h+c*c;u<i&&(i=u,s=a)}),s}function _e(e,t,n){let r=Math.max(0,(e?.length??0)-1),s=a=>Math.min(r,Math.max(0,Math.round(a))),i=s(Number.isFinite(n)?n:0);if(t==null||!Number.isFinite(t))return{travelled:null,approach:null,rest:[0,r]};let o=s(t);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,r]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),r]}}var zt=320,ve=180,Qe=16,tn="5 4",en=60,nn=180,v=e=>typeof e=="number"&&Number.isFinite(e);function rn(e,t,n){let r=e.tracking;if(r?.boarded)return r.arrival?`${m.onBoard} \xB7 ${m.arrive} ${S(r.arrival,n)}`:m.onBoard;let s=(e.options??[]).find(a=>a?.departure),i=r?.departure??s?.departure??null;if(!i)return null;let o=r&&v(r.stops_away)?` \xB7 ${r.stops_away} ${m.stopsAway}`:"";return`${N(i,t)} min${o}`}function sn(e,t,n){let r=rn(e,t,n);return r?l`<div class="answer leave-main">${r}</div>`:st(e,t,n)}var Bt=e=>l`<div class="message map-note">${e}</div>`;function Jt(e,t,n,r,s,i,o){if(!t)return p;let a=e.slice(t[0],t[1]+1);return a.length<2?p:A`<polyline class=${n} points=${a.map(c=>c.join(",")).join(" ")}
    fill="none" stroke=${r} stroke-width=${s} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?tn:p}
    opacity=${o??p}></polyline>`}function on(e,t,n){if(!e.updated)return{chip:p,stale:!1};let r=pe(e.updated,t);return r>=nn?{chip:l`<span class="gps-chip" style="color:${f.red}">${m.lastSeen} ${S(e.updated,n)}</span>`,stale:!0}:r>=en?{chip:l`<span class="gps-chip" style="color:${f.grey}">${m.gps} ${Math.floor(r/60)} ${m.minAgo}</span>`,stale:!1}:{chip:l`<span class="gps-chip" style="color:var(--primary-text-color)">${m.gps} ${r} ${m.secAgo}</span>`,stale:!1}}function an([e,t],n,r){let s=v(n)?A`<polygon class="bus-arrow" points="${e},${t-11} ${e-3.5},${t-6} ${e+3.5},${t-6}"
        fill=${f.red} transform="rotate(${n} ${e} ${t})"></polygon>`:p,i=r?A`<circle class="bus hollow" cx=${e} cy=${t} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:A`<circle class="bus" cx=${e} cy=${t} r="5" fill=${f.red}></circle>`;return A`${s}${i}`}function ln(e){return Math.min(zt-30,Math.max(30,e))}function be(e,t,n){let r=nt(e);if(e.active===!1)return l`${r}${Ht(e,t,n)}`;let s=sn(e,t,n);if(!(e.capabilities??[]).includes("vehicle_positions"))return l`${r}${s}${Bt(m.liveUnavailable)}`;let i=e.geometry,o=(Array.isArray(i?.points)?i.points:[]).filter(g=>Array.isArray(g)&&v(g[0])&&v(g[1]));if(!i||o.length<2)return l`${r}${s}${Bt(m.routeUnavailable)}`;let a=$e(o,zt,ve,Qe),c=o.map(([g,x])=>a(g,x)),h=(Array.isArray(i.stops)?i.stops:[]).filter(Boolean),u=v(i.origin_index)?i.origin_index:-1,d=h[u],y=d&&v(d.latitude)&&v(d.longitude)?jt(o,[d.latitude,d.longitude]):0,$=e.tracking??null,_=$?.vehicle&&v($.vehicle.latitude)&&v($.vehicle.longitude)?$.vehicle:null,q=_?jt(o,[_.latitude,_.longitude]):null,T=_e(o,q,y),D=!!i.approximate,it=h.map((g,x)=>{if(!v(g.latitude)||!v(g.longitude))return p;let[U,I]=a(g.latitude,g.longitude);return x===u?A`<rect class="origin-stop" x=${U-3.5} y=${I-3.5} width="7" height="7" fill=${f.orange}></rect>`:A`<circle class="stop" cx=${U} cy=${I} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.navy} stroke-width="1.2"></circle>`}),H=[...new Set([0,u,h.length-1])].filter(g=>g>=0&&g<h.length).map(g=>{let x=h[g];if(!v(x.latitude)||!v(x.longitude))return p;let[U,I]=a(x.latitude,x.longitude);return A`<text class="stop-label" x=${ln(U)} y=${I>24?I-7:I+14}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${x.name??""}</text>`}),$t=(Array.isArray($?.others)?$.others:[]).filter(g=>g&&v(g.latitude)&&v(g.longitude)).map(g=>{let[x,U]=a(g.latitude,g.longitude);return A`<circle class="other-bus" cx=${x} cy=${U} r="3.5" fill=${f.grey}></circle>`}),ot=_?on(_,t,n):{chip:p,stale:!1},b=_?an(a(_.latitude,_.longitude),_.bearing??null,ot.stale):p,w=D?A`<text class="approx-label" x=${zt-4} y=${ve-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${m.approximate}</text>`:p;return l`${r}${s}
    <svg class="route" viewBox="0 0 320 180" width="100%" role="img" aria-label=${e.name??""}>
      ${Jt(c,T.travelled,"travelled",f.navy,2,D,.3)}
      ${Jt(c,T.rest,"rest",f.navy,2,D)}
      ${Jt(c,T.approach,"approach",f.orange,4,D)}
      ${it}${H}${$t}${b}${w}
    </svg>
    ${_?ot.chip:Bt(m.liveFrom)}`}function xe(e){let t=e.find(s=>s.active);if(t)return t;let n=s=>{let i=s.next_active?Date.parse(s.next_active):NaN;return Number.isNaN(i)?1/0:i},r=null;for(let s of e)(r===null||n(s)<n(r))&&(r=s);return r}var yt=class{constructor(t,n,r,s){this._fetch=t;this._intervalMs=n;this._onData=r;this._onError=s;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let t=await this._fetch();this._running&&this._onData(t)}catch(t){this._running&&this._onError(t)}finally{this._inFlight=!1}}}};var cn=2e4,pn=3e4,un=15e3,dn={leave_by:3,journey:4,board:4,map:6},k=class extends R{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._onVisibility=()=>{document.visibilityState==="visible"&&(this._now=new Date,this._tickStart())};this._toggleMap=()=>{this._showJourney=!this._showJourney};this._onTapKey=n=>{(n.key==="Enter"||n.key===" ")&&(n.preventDefault(),this._toggleMap())}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(n){n.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let n=this._config;return n?n.layout==="board"?n.board?[n.board]:[]:[...new Set(n.journeys??[])].slice(0,2):[]}_patch(n,r){let s=this._subs[n]??{error:!1,removed:!1};this._subs={...this._subs,[n]:{...s,...r}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let n=this._config.layout==="board"?pn:cn;this._now=new Date,this._tickStart(),document.addEventListener("visibilitychange",this._onVisibility);for(let r of this._ids()){let s=new yt(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:r}),n,i=>this._patch(r,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(r,{removed:!0,error:!1}),s.stop()):this._patch(r,{error:!0})});this._pollers.set(r,s),s.start()}}_tickStart(){this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=setInterval(()=>{document.visibilityState==="visible"&&(this._now=new Date)},un)}_stopPolling(){document.removeEventListener("visibilitychange",this._onVisibility);for(let n of this._pollers.values())n.stop();this._pollers.clear(),this._tickTimer!==void 0&&clearInterval(this._tickTimer),this._tickTimer=void 0}setConfig(n){let r=n?.layout??"leave_by";if(r==="board"){if(!n.board)throw new Error(m.chooseBoard)}else if(!n?.journeys||n.journeys.length===0)throw new Error(m.chooseJourney);this._config={...n,layout:r},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return dn[this._config?.layout??"leave_by"]??3}static async getStubConfig(n){let r=[];try{r=(await n.callWS({type:"transit_commute/list"}))?.items??[]}catch{r=[]}let s=r.find(o=>o.type==="journey"),i=[];if(s){i.push(s.subentry_id);let o=s.pair_id?r.find(a=>a.type==="journey"&&a.pair_id===s.pair_id&&a!==s):void 0;o&&i.push(o.subentry_id)}return{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_tappable(n,r,s){return l`<div class=${n} role="button" tabindex="0" aria-label=${r}
      @click=${this._toggleMap} @keydown=${this._onTapKey}>${s}</div>`}_renderJourney(n,r,s){switch(this._config?.layout){case"journey":return Ut(n,r,s);case"map":return this._showJourney?this._tappable("journey-tap",m.showMap,Ut(n,r,s)):this._tappable("map-tap",m.showJourney,be(n,r,s));default:return he(n,r,s)}}_renderBoard(n,r,s){return me(n,r,s,this._config?.max_departures??8)}_body(){let n=this._config,r=this._ids(),s=r.map(u=>this._subs[u]).filter(u=>!!u),i=s.filter(u=>!u.removed);if(r.length>0&&s.length===r.length&&i.length===0)return l`<div class="message">${m.removed}</div>`;let o=i.some(u=>u.error),a=o?l`<span class="chip" style="background:${f.grey}">${m.connectionLost}</span>`:p,c=this.hass,h;try{if(c)if(n.layout==="board"){let u=i[0]?.data;u&&u.type==="board"&&(h=this._renderBoard(u,this._now,c))}else{let u=i.map(y=>y.data).filter(y=>!!y&&y.type==="journey"),d=xe(u);d&&(h=this._renderJourney(d,this._now,c))}}catch{h=void 0}if(!h){let u=o?m.unreachable:m.loading;return l`<div class="title">${m.title}</div><div class="message">${u}</div>`}return l`${a}${h}`}render(){return this._config?l`<ha-card>${this._body()}
      <div class="attribution">${m.attribution}</div></ha-card>`:p}};k.styles=oe,j([dt({attribute:!1})],k.prototype,"hass",2),j([et()],k.prototype,"_config",2),j([et()],k.prototype,"_subs",2),j([et()],k.prototype,"_now",2),j([et()],k.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",k);window.customCards=window.customCards||[];window.customCards.some(e=>e.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{k as TransitCommuteCard};
