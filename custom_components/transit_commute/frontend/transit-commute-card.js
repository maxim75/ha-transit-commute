var Ht=Object.defineProperty;var jt=Object.getOwnPropertyDescriptor;var A=(n,e,t,r)=>{for(var s=r>1?void 0:r?jt(e,t):e,i=n.length-1,o;i>=0;i--)(o=n[i])&&(s=(r?o(e,t,s):o(s))||s);return r&&s&&Ht(e,t,s),s};var ue=globalThis,pe=ue.ShadowRoot&&(ue.ShadyCSS===void 0||ue.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Ae=Symbol(),Ze=new WeakMap,Z=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==Ae)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(pe&&e===void 0){let r=t!==void 0&&t.length===1;r&&(e=Ze.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),r&&Ze.set(t,e))}return e}toString(){return this.cssText}},F=n=>new Z(typeof n=="string"?n:n+"",void 0,Ae),Se=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((r,s,i)=>r+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[i+1],n[0]);return new Z(t,n,Ae)},Qe=(n,e)=>{if(pe)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let r=document.createElement("style"),s=ue.litNonce;s!==void 0&&r.setAttribute("nonce",s),r.textContent=t.cssText,n.appendChild(r)}},we=pe?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let r of e.cssRules)t+=r.cssText;return F(t)})(n):n;var{is:Ut,defineProperty:It,getOwnPropertyDescriptor:Bt,getOwnPropertyNames:Jt,getOwnPropertySymbols:zt,getPrototypeOf:Ft}=Object,de=globalThis,et=de.trustedTypes,qt=et?et.emptyScript:"",Vt=de.reactiveElementPolyfillSupport,Q=(n,e)=>n,ee={toAttribute(n,e){switch(e){case Boolean:n=n?qt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},he=(n,e)=>!Ut(n,e),tt={attribute:!0,type:String,converter:ee,reflect:!1,useDefault:!1,hasChanged:he};Symbol.metadata??=Symbol("metadata"),de.litPropertyMetadata??=new WeakMap;var D=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=tt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let r=Symbol(),s=this.getPropertyDescriptor(e,r,t);s!==void 0&&It(this.prototype,e,s)}}static getPropertyDescriptor(e,t,r){let{get:s,set:i}=Bt(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let a=s?.call(this);i?.call(this,o),this.requestUpdate(e,a,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??tt}static _$Ei(){if(this.hasOwnProperty(Q("elementProperties")))return;let e=Ft(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Q("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Q("properties"))){let t=this.properties,r=[...Jt(t),...zt(t)];for(let s of r)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[r,s]of t)this.elementProperties.set(r,s)}this._$Eh=new Map;for(let[t,r]of this.elementProperties){let s=this._$Eu(t,r);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let r=new Set(e.flat(1/0).reverse());for(let s of r)t.unshift(we(s))}else e!==void 0&&t.push(we(e));return t}static _$Eu(e,t){let r=t.attribute;return r===!1?void 0:typeof r=="string"?r:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let r of t.keys())this.hasOwnProperty(r)&&(e.set(r,this[r]),delete this[r]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Qe(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,r){this._$AK(e,r)}_$ET(e,t){let r=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,r);if(s!==void 0&&r.reflect===!0){let i=(r.converter?.toAttribute!==void 0?r.converter:ee).toAttribute(t,r.type);this._$Em=e,i==null?this.removeAttribute(s):this.setAttribute(s,i),this._$Em=null}}_$AK(e,t){let r=this.constructor,s=r._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let i=r.getPropertyOptions(s),o=typeof i.converter=="function"?{fromAttribute:i.converter}:i.converter?.fromAttribute!==void 0?i.converter:ee;this._$Em=s;let a=o.fromAttribute(t,i.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(e,t,r,s=!1,i){if(e!==void 0){let o=this.constructor;if(s===!1&&(i=this[e]),r??=o.getPropertyOptions(e),!((r.hasChanged??he)(i,t)||r.useDefault&&r.reflect&&i===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,r))))return;this.C(e,t,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:r,reflect:s,wrapped:i},o){r&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),i!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||r||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,i]of this._$Ep)this[s]=i;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[s,i]of r){let{wrapped:o}=i,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,i,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(t)):this._$EM()}catch(r){throw e=!1,this._$EM(),r}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};D.elementStyles=[],D.shadowRootOptions={mode:"open"},D[Q("elementProperties")]=new Map,D[Q("finalized")]=new Map,Vt?.({ReactiveElement:D}),(de.reactiveElementVersions??=[]).push("2.1.2");var Te=globalThis,nt=n=>n,me=Te.trustedTypes,rt=me?me.createPolicy("lit-html",{createHTML:n=>n}):void 0,ct="$lit$",M=`lit$${Math.random().toFixed(9).slice(2)}$`,ut="?"+M,Wt=`<${ut}>`,P=document,ne=()=>P.createComment(""),re=n=>n===null||typeof n!="object"&&typeof n!="function",Me=Array.isArray,Yt=n=>Me(n)||typeof n?.[Symbol.iterator]=="function",Ee=`[ 	
\f\r]`,te=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,st=/-->/g,it=/>/g,O=RegExp(`>|${Ee}(?:([^\\s"'>=/]+)(${Ee}*=${Ee}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ot=/'/g,at=/"/g,pt=/^(?:script|style|textarea|title)$/i,Oe=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),c=Oe(1),S=Oe(2),Dn=Oe(3),H=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),lt=new WeakMap,N=P.createTreeWalker(P,129);function dt(n,e){if(!Me(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return rt!==void 0?rt.createHTML(e):e}var Gt=(n,e)=>{let t=n.length-1,r=[],s,i=e===2?"<svg>":e===3?"<math>":"",o=te;for(let a=0;a<t;a++){let l=n[a],h,d,m=-1,y=0;for(;y<l.length&&(o.lastIndex=y,d=o.exec(l),d!==null);)y=o.lastIndex,o===te?d[1]==="!--"?o=st:d[1]!==void 0?o=it:d[2]!==void 0?(pt.test(d[2])&&(s=RegExp("</"+d[2],"g")),o=O):d[3]!==void 0&&(o=O):o===O?d[0]===">"?(o=s??te,m=-1):d[1]===void 0?m=-2:(m=o.lastIndex-d[2].length,h=d[1],o=d[3]===void 0?O:d[3]==='"'?at:ot):o===at||o===ot?o=O:o===st||o===it?o=te:(o=O,s=void 0);let _=o===O&&n[a+1].startsWith("/>")?" ":"";i+=o===te?l+Wt:m>=0?(r.push(h),l.slice(0,m)+ct+l.slice(m)+M+_):l+M+(m===-2?a:_)}return[dt(n,i+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),r]},se=class n{constructor({strings:e,_$litType$:t},r){let s;this.parts=[];let i=0,o=0,a=e.length-1,l=this.parts,[h,d]=Gt(e,t);if(this.el=n.createElement(h,r),N.currentNode=this.el.content,t===2||t===3){let m=this.el.content.firstChild;m.replaceWith(...m.childNodes)}for(;(s=N.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let m of s.getAttributeNames())if(m.endsWith(ct)){let y=d[o++],_=s.getAttribute(m).split(M),x=/([.?@])?(.*)/.exec(y);l.push({type:1,index:i,name:x[2],strings:_,ctor:x[1]==="."?Le:x[1]==="?"?ke:x[1]==="@"?Re:V}),s.removeAttribute(m)}else m.startsWith(M)&&(l.push({type:6,index:i}),s.removeAttribute(m));if(pt.test(s.tagName)){let m=s.textContent.split(M),y=m.length-1;if(y>0){s.textContent=me?me.emptyScript:"";for(let _=0;_<y;_++)s.append(m[_],ne()),N.nextNode(),l.push({type:2,index:++i});s.append(m[y],ne())}}}else if(s.nodeType===8)if(s.data===ut)l.push({type:2,index:i});else{let m=-1;for(;(m=s.data.indexOf(M,m+1))!==-1;)l.push({type:7,index:i}),m+=M.length-1}i++}}static createElement(e,t){let r=P.createElement("template");return r.innerHTML=e,r}};function q(n,e,t=n,r){if(e===H)return e;let s=r!==void 0?t._$Co?.[r]:t._$Cl,i=re(e)?void 0:e._$litDirective$;return s?.constructor!==i&&(s?._$AO?.(!1),i===void 0?s=void 0:(s=new i(n),s._$AT(n,t,r)),r!==void 0?(t._$Co??=[])[r]=s:t._$Cl=s),s!==void 0&&(e=q(n,s._$AS(n,e.values),s,r)),e}var Ce=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:r}=this._$AD,s=(e?.creationScope??P).importNode(t,!0);N.currentNode=s;let i=N.nextNode(),o=0,a=0,l=r[0];for(;l!==void 0;){if(o===l.index){let h;l.type===2?h=new ie(i,i.nextSibling,this,e):l.type===1?h=new l.ctor(i,l.name,l.strings,this,e):l.type===6&&(h=new De(i,this,e)),this._$AV.push(h),l=r[++a]}o!==l?.index&&(i=N.nextNode(),o++)}return N.currentNode=P,s}p(e){let t=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(e,r,t),t+=r.strings.length-2):r._$AI(e[t])),t++}},ie=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,r,s){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=r,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=q(this,e,t),re(e)?e===p||e==null||e===""?(this._$AH!==p&&this._$AR(),this._$AH=p):e!==this._$AH&&e!==H&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Yt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==p&&re(this._$AH)?this._$AA.nextSibling.data=e:this.T(P.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:r}=e,s=typeof r=="number"?this._$AC(e):(r.el===void 0&&(r.el=se.createElement(dt(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===s)this._$AH.p(t);else{let i=new Ce(s,this),o=i.u(this.options);i.p(t),this.T(o),this._$AH=i}}_$AC(e){let t=lt.get(e.strings);return t===void 0&&lt.set(e.strings,t=new se(e)),t}k(e){Me(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,r,s=0;for(let i of e)s===t.length?t.push(r=new n(this.O(ne()),this.O(ne()),this,this.options)):r=t[s],r._$AI(i),s++;s<t.length&&(this._$AR(r&&r._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let r=nt(e).nextSibling;nt(e).remove(),e=r}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},V=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,r,s,i){this.type=1,this._$AH=p,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=i,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=p}_$AI(e,t=this,r,s){let i=this.strings,o=!1;if(i===void 0)e=q(this,e,t,0),o=!re(e)||e!==this._$AH&&e!==H,o&&(this._$AH=e);else{let a=e,l,h;for(e=i[0],l=0;l<i.length-1;l++)h=q(this,a[r+l],t,l),h===H&&(h=this._$AH[l]),o||=!re(h)||h!==this._$AH[l],h===p?e=p:e!==p&&(e+=(h??"")+i[l+1]),this._$AH[l]=h}o&&!s&&this.j(e)}j(e){e===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Le=class extends V{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===p?void 0:e}},ke=class extends V{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==p)}},Re=class extends V{constructor(e,t,r,s,i){super(e,t,r,s,i),this.type=5}_$AI(e,t=this){if((e=q(this,e,t,0)??p)===H)return;let r=this._$AH,s=e===p&&r!==p||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,i=e!==p&&(r===p||s);s&&this.element.removeEventListener(this.name,this,r),i&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},De=class{constructor(e,t,r){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(e){q(this,e)}};var Xt=Te.litHtmlPolyfillSupport;Xt?.(se,ie),(Te.litHtmlVersions??=[]).push("3.3.3");var ht=(n,e,t)=>{let r=t?.renderBefore??e,s=r._$litPart$;if(s===void 0){let i=t?.renderBefore??null;r._$litPart$=s=new ie(e.insertBefore(ne(),i),i,void 0,t??{})}return s._$AI(n),s};var Ne=globalThis,C=class extends D{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=ht(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return H}};C._$litElement$=!0,C.finalized=!0,Ne.litElementHydrateSupport?.({LitElement:C});var Kt=Ne.litElementPolyfillSupport;Kt?.({LitElement:C});(Ne.litElementVersions??=[]).push("4.2.2");var Zt={attribute:!0,type:String,converter:ee,reflect:!1,hasChanged:he},Qt=(n=Zt,e,t)=>{let{kind:r,metadata:s}=t,i=globalThis.litPropertyMetadata.get(s);if(i===void 0&&globalThis.litPropertyMetadata.set(s,i=new Map),r==="setter"&&((n=Object.create(n)).wrapped=!0),i.set(t.name,n),r==="accessor"){let{name:o}=t;return{set(a){let l=e.get.call(this);e.set.call(this,a),this.requestUpdate(o,l,n,!0,a)},init(a){return a!==void 0&&this.C(o,void 0,n,a),a}}}if(r==="setter"){let{name:o}=t;return function(a){let l=this[o];e.call(this,a),this.requestUpdate(o,l,n,!0,a)}}throw Error("Unsupported decorator location: "+r)};function fe(n){return(e,t)=>typeof t=="object"?Qt(n,e,t):((r,s,i)=>{let o=s.hasOwnProperty(i);return s.constructor.createProperty(i,r),o?Object.getOwnPropertyDescriptor(s,i):void 0})(n,e,t)}function L(n){return fe({...n,state:!0,attribute:!1})}var W=new Set,ye=new Date,Y;function ft(){ye=new Date;for(let n of[...W])n(ye)}function Pe(){Y!==void 0&&clearTimeout(Y),Y=void 0}function He(){Pe(),!(W.size===0||document.visibilityState!=="visible")&&(Y=setTimeout(()=>{Y=void 0,document.visibilityState==="visible"&&(ft(),He())},15e3-Date.now()%15e3))}function mt(){document.visibilityState==="visible"?(ft(),He()):Pe()}function gt(n){return W.size===0&&(ye=new Date,document.addEventListener("visibilitychange",mt)),W.add(n),n(ye),Y===void 0&&He(),()=>{!W.delete(n)||W.size>0||(document.removeEventListener("visibilitychange",mt),Pe())}}var u={title:"Transit Commute",loading:"Loading\u2026",attribution:"Data: Transport for NSW, CC BY 4.0",chooseJourney:"Choose a journey",chooseBoard:"Choose a stop board",removed:"This journey or stop board was removed. Edit the card to choose another.",unreachable:"Can't reach Transit Commute",connectionLost:"Connection lost",scheduled:"scheduled",cancelled:"Cancelled",leaveIn:"Leave in",run:"Run",fromLocation:"from your location",next:"Next:",noUpcoming:"No upcoming window",noServices:"No services found",live:"live",noDepartures:"No departures in the next hour",liveUnavailable:"Live position unavailable",routeUnavailable:"Route not available yet",liveFrom:"Live position shows from 30 min before departure",approximate:"approximate",onBoard:"On board",arrive:"arrive",stopsAway:"stops away",gps:"GPS",secAgo:"s ago",minAgo:"min ago",lastSeen:"last seen",showJourney:"Show journey details",showMap:"Show live map",editorEmpty:"Add a journey or stop board in Settings \u2192 Devices & services \u2192 Transit Commute first.",editorLayout:"Layout",editorJourney:"Journey",editorReturn:"Return trip",editorSelect:"Select\u2026",editorNone:"None",editorBoard:"Stop board",editorMax:"Max departures",layoutLeaveBy:"Leave by",layoutJourney:"Journey",layoutBoard:"Departure board",layoutMap:"Live map"},je={MANY_SEATS:"Many seats",FEW_SEATS:"Few seats",STANDING_ONLY:"Standing only",FULL:"Full"};var en=[["leave_by",u.layoutLeaveBy],["journey",u.layoutJourney],["board",u.layoutBoard],["map",u.layoutMap]],j=class extends C{constructor(){super(...arguments);this._config={layout:"leave_by"};this._items=[];this._loaded=!1;this._fetched=!1}set hass(t){this._hass=t,!this._fetched&&(this._fetched=!0,t.callWS({type:"transit_commute/list"}).then(r=>{this._items=r?.items??[],this._loaded=!0}).catch(r=>{this._error=String(r?.message??r??""),this._loaded=!0}))}get hass(){return this._hass}setConfig(t){this._config={...t,layout:t?.layout??"leave_by"}}_journeys(){return this._items.filter(t=>t.type==="journey")}_partner(t){let r=this._items.find(s=>s.subentry_id===t);if(r?.pair_id)return this._journeys().find(s=>s.pair_id===r.pair_id&&s.subentry_id!==t)?.subentry_id}_emit(t){this._config=t,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:t},bubbles:!0,composed:!0}))}_onLayout(t){let r=t.target.value,{journeys:s,board:i,max_departures:o,...a}=this._config;if(r==="board"){let l=this._items.find(h=>h.type==="board")?.subentry_id;this._emit({...a,layout:r,board:i??l,max_departures:o??8})}else{let l=this._journeys()[0]?.subentry_id,h=s?.length?s:l?[l,this._partner(l)]:[];this._emit({...a,layout:r,journeys:h.filter(d=>!!d)})}}_onJourney(t){let r=t.target.value,s=this._partner(r);this._emit({...this._config,journeys:s?[r,s]:[r]})}_onReturn(t){let r=t.target.value,s=this._config.journeys?.[0];s&&this._emit({...this._config,journeys:r?[s,r]:[s]})}_onBoard(t){this._emit({...this._config,board:t.target.value})}_onMax(t){let r=Math.round(Number(t.target.value));Number.isFinite(r)&&this._emit({...this._config,max_departures:Math.min(20,Math.max(1,r))})}_options(t,r,s=!0){let i=t.some(a=>a.subentry_id===r);return[...s&&!i?[c`<option value="" disabled selected>${u.editorSelect}</option>`]:[],...t.map(a=>c`<option value=${a.subentry_id} ?selected=${a.subentry_id===r}>
        ${a.title}
      </option>`)]}render(){let t=this._config;if(!this._loaded)return c`<div class="empty">${u.loading}</div>`;if(this._error!==void 0||this._items.length===0)return c`<div class="empty">${u.editorEmpty}</div>
        ${this._error?c`<div class="err">${this._error}</div>`:p}${this._style()}`;let r=this._journeys(),s=t.journeys?.[0],i=t.journeys?.[1],o=r.filter(l=>l.subentry_id!==s),a=t.layout==="board";return c`${this._style()}
      <label>${u.editorLayout}
        <select data-field="layout" @change=${this._onLayout}>
          ${en.map(([l,h])=>c`<option value=${l} ?selected=${l===t.layout}>${h}</option>`)}
        </select>
      </label>
      ${a?c`<label>${u.editorBoard}
              <select data-field="board" @change=${this._onBoard}>
                ${this._options(this._items.filter(l=>l.type==="board"),t.board)}
              </select>
            </label>
            <label>${u.editorMax}
              <input
                data-field="max_departures"
                type="number"
                min="1"
                max="20"
                .value=${String(t.max_departures??8)}
                @change=${this._onMax}
              />
            </label>`:c`<label>${u.editorJourney}
              <select data-field="journey" @change=${this._onJourney}>
                ${this._options(r,s)}
              </select>
            </label>
            <label>${u.editorReturn}
              <select data-field="return" @change=${this._onReturn}>
                <option value="" ?selected=${!i}>${u.editorNone}</option>
                ${i?this._options(o,i):this._options(o,void 0,!1)}
              </select>
            </label>`}`}_style(){return c`<style>
      :host { display: block; }
      label { display: block; margin-bottom: 12px; color: var(--primary-text-color); }
      select, input { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px; }
      .err { color: var(--secondary-text-color); margin-top: 8px; }
    </style>`}};A([L()],j.prototype,"_config",2),A([L()],j.prototype,"_items",2),A([L()],j.prototype,"_error",2),A([L()],j.prototype,"_loaded",2);customElements.get("transit-commute-card-editor")||customElements.define("transit-commute-card-editor",j);var f={navy:"#1b2a4a",orange:"#e8731b",teal:"#0f8b8d",red:"#d7263d",grey:"#8a94a6",green:"#2fa84f"},yt=Se`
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
    background: ${F(f.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${F(f.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${F(f.orange)};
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
`;var tn={on_time:{label:"On time",color:f.teal},cancelled:{label:"Cancelled",color:f.red},disrupted:{label:"Disrupted",color:f.orange},scheduled_only:{label:"Scheduled",color:f.grey},no_service:{label:"No service",color:f.grey},inactive:{label:"Inactive",color:f.grey}};function $t(n,e){return n==="late"?{label:`Late +${e??0} min`,color:f.red}:tn[n]??{label:String(n??""),color:f.grey}}function _e(n){return!n||!Object.prototype.hasOwnProperty.call(je,n)?null:je[n]}var _t={train:"#e8731b",metro:"#0f8b8d",light_rail:"#b5233c",bus:"#1f6fb2",ferry:"#2b8a3e",coach:"#6b4fa0",school_bus:"#6b4fa0",on_demand:"#6b4fa0",other:"#5f6b7a",walk:"#5f6b7a"};function $e(n){return n&&_t[n]||_t.other}function vt(n){let e=n?.trim().split(/\s+/)[0];return e||null}var ve=n=>n instanceof Date?n:new Date(n);function U(n,e){let t=ve(n).getTime()-e.getTime();return Number.isFinite(t)?Math.max(0,Math.floor(t/6e4)):0}function Ie(n,e){let t=e.getTime()-ve(n).getTime();return Number.isFinite(t)?Math.max(0,Math.floor(t/1e3)):0}function bt(n,e){return Math.floor(Ie(n,e)/60)}function xt(n){return n.locale?.time_zone==="server"?n.config?.time_zone:void 0}function w(n,e){let t={hour:"2-digit",minute:"2-digit"};e.locale?.time_format==="12"?t.hour12=!0:e.locale?.time_format==="24"&&(t.hour12=!1);let r=xt(e);return r&&(t.timeZone=r),new Intl.DateTimeFormat(e.locale?.language,t).format(ve(n))}function Ue(n,e){return new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",...e?{timeZone:e}:{}}).format(n)}function nn(n){let[e,t,r]=n.split("-").map(Number);return new Date(Date.UTC(e,t-1,r+1)).toISOString().slice(0,10)}function At(n,e,t){let r=ve(n),s=xt(t),i=w(r,t),o=Ue(r,s);return o===Ue(e,s)?`today ${i}`:o===nn(Ue(e,s))?`tomorrow ${i}`:`${new Intl.DateTimeFormat(t.locale?.language,{weekday:"short",...s?{timeZone:s}:{}}).format(r)} ${i}`}function G(n){return n?c`<span class="live-dot" aria-label=${u.live}></span>`:c`<span class="scheduled">${u.scheduled}</span>`}function oe(n){let e=$t(n.status,n.delay_minutes);return c`<div class="header">
    <span class="title">${n.name}</span>
    <span class="chip" style="background:${e.color}">${e.label}</span>
  </div>`}function X(n){return(n?.legs??[]).some(e=>e&&e.mode!=="walk"&&e.is_cancelled===!0)}function St(n){return(n?.legs??[]).find(t=>t&&t.mode!=="walk")?.is_realtime===!0}function ae(n,e,t=!1){let r=vt(e);return r?c`<span class="badge ${t?"struck":""}" style="background:${$e(n)}">${r}</span>`:p}function Be(n){let e=(n??[]).filter(t=>t&&t.mode!=="walk").map(t=>ae(t.mode,t.line,!!t.is_cancelled));return c`${e}`}function Je(n,e,t){return X(n)?c`<div class="option-row cancelled">
      ${Be(n.legs)}
      ${n.departure?c`<span class="struck">dep ${w(n.departure,t)}</span>`:p}
      <span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>
    </div>`:c`<div class="option-row">
    ${Be(n.legs)}
    ${n.departure?c`<span>dep ${w(n.departure,t)}</span>`:p}
    ${n.departure?c`<span>${U(n.departure,e)} min</span>`:p}
    ${G(St(n))}
  </div>`}function ze(n,e,t){return c`<div class="message">
    ${n.next_active?`${u.next} ${At(n.next_active,e,t)}`:u.noUpcoming}
  </div>`}function rn(n,e){if(!n.leave_by)return p;let t=U(n.leave_by,e),r=n.walk_source==="location"?c`<div class="sub">${u.fromLocation}</div>`:p,s=t<1?c`<span class="leave-num" style="color:${f.red}">${u.run}</span>`:c`${u.leaveIn} <span class="leave-num" style=${t<3?`color:${f.orange}`:""}>${t}</span> min`;return c`<div class="leave-main">${s}</div>${r}`}function sn(n,e){let t=X(n);return c`<div class="option-main">
    ${Be(n.legs)}
    <span class=${t?"struck":""}>
      dep ${n.departure?w(n.departure,e):"\u2014"} → arr
      ${n.arrival?w(n.arrival,e):"\u2014"}
    </span>
    ${t?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:G(St(n))}
  </div>`}function Fe(n){let e=(n.alerts??[]).find(r=>r?.counts);if(!e)return p;let t=n.impact_minutes!=null?c` +${n.impact_minutes} min`:p;return c`<div class="disruption">${e.title}${t}</div>`}function le(n,e,t){return n.active===!1?ze(n,e,t):c`<div class="message">${u.noServices}</div>`}function wt(n,e,t){let r=oe(n),s=(n.options??[]).filter(Boolean);return n.active===!1||s.length===0?c`${r}${le(n,e,t)}`:c`${r}${X(s[0])?p:rn(n,e)}${sn(s[0],t)}
    ${s.slice(1,3).map(i=>Je(i,e,t))}
    ${Fe(n)}`}function on(n){let e=n?.trim();return e?/^[A-Za-z]{2,}\b/.test(e)?e:`Platform ${e}`:null}function an(n,e){let t=n.is_cancelled===!0,r=on(n.platform),s=_e(n.occupancy),i=n.estimated??n.planned,o=i?U(i,e):null;return c`<div class="board-row">
    ${ae(n.mode,n.line,t)}
    <span class="headsign ${t?"struck":""}">${n.headsign??""}</span>
    ${r?c`<span class="platform">${r}</span>`:p}
    ${t?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:c`${o!=null?c`<span class="minutes">${o===0?"Now":`${o} min`}</span>`:p}
        ${G(!!n.is_realtime)}
        ${s?c`<span class="occupancy">${s}</span>`:p}`}
  </div>`}function ln(n){let e=Number(n);return Number.isFinite(e)&&e>=1?Math.min(20,Math.floor(e)):8}function Et(n,e,t,r){let s=c`<div class="header"><span class="title">${n.stop?.name||n.name}</span></div>`,i=(n.departures??[]).filter(Boolean).slice(0,ln(r));return i.length===0?c`${s}<div class="message">${u.noDepartures}</div>`:c`${s}${i.map(o=>an(o,e))}`}var Lt=n=>{if(!n)return null;let e=new Date(n).getTime();return Number.isNaN(e)?null:e},Ct=n=>Lt(n.departure_estimated??n.departure_planned),cn=n=>Lt(n.arrival_estimated??n.arrival_planned);function un(n,e){let t=(n?.legs??[]).filter(Boolean),r=[];return t.forEach((s,i)=>{let o=Ct(s),a=cn(s),l=o!=null&&a!=null?Math.max(0,(a-o)/6e4):0;r.push({kind:"leg",mode:s.mode,line:s.line??null,minutes:l,risky:!1});let h=t[i+1];if(!h)return;let d=Ct(h);if(a==null||d==null)return;let m=(d-a)/6e4;m<=0||r.push({kind:"gap",mode:"",line:null,minutes:m,risky:s.mode!=="walk"&&h.mode!=="walk"&&m<e})}),r}function pn(n,e){let t=`flex-grow:${e};flex-basis:0;`;return n.kind==="gap"?t+(n.risky?`background:${f.red};`:"background:transparent;"):n.mode==="walk"?t+`background:${f.grey};border:1px dashed ${f.navy};`:t+`background:${$e(n.mode)};`}function dn(n,e){let t=un(n,e),r=t.reduce((s,i)=>s+i.minutes,0);return c`<div class="strip">
    ${t.map(s=>{let i=r>0?s.minutes:1,o=s.kind==="gap"?`seg gap${s.risky?" risky":""}`:`seg${s.mode==="walk"?" walk":""}`;return c`<div class=${o} style=${pn(s,i)}></div>`})}
  </div>`}function hn(n,e){let t=n.departure_estimated??n.departure_planned,r=n.arrival_estimated??n.arrival_planned,s=o=>o?w(o,e):"\u2014",i=_e(n.occupancy);return c`<div class="leg-row">
    ${ae(n.mode,n.line,!!n.is_cancelled)}
    <span class=${n.is_cancelled?"struck":""}>
      ${n.origin?.name??""} ${s(t)} → ${n.destination?.name??""} ${s(r)}
    </span>
    ${n.is_cancelled?c`<span class="cancelled-label" style="color:${f.red}">${u.cancelled}</span>`:c`${G(!!n.is_realtime)}${i?c`<span class="occupancy">${i}</span>`:p}`}
  </div>`}function qe(n,e,t){let r=oe(n),s=(n.options??[]).filter(Boolean);if(n.active===!1||s.length===0)return c`${r}${le(n,e,t)}`;let i=s[0],o=(i.legs??[]).filter(a=>a&&a.mode!=="walk");return c`${r}${dn(i,n.min_transfer_minutes??0)}
    ${o.map(a=>hn(a,t))}
    ${s.slice(1,3).map(a=>Je(a,e,t))}
    ${Fe(n)}`}var kt=Math.PI/180,Ve=n=>Array.isArray(n)&&Number.isFinite(n[0])&&Number.isFinite(n[1]);function Rt(n,e,t,r){let s=(n??[]).filter(Ve),i=e/2,o=t/2;if(s.length===0)return()=>[i,o];let a=s.reduce((v,E)=>v+E[0],0)/s.length,l=Math.cos(a*kt),h=v=>v*l,d=v=>-v,m=1/0,y=-1/0,_=1/0,x=-1/0;for(let[v,E]of s)m=Math.min(m,h(E)),y=Math.max(y,h(E)),_=Math.min(_,d(v)),x=Math.max(x,d(v));let k=y-m,K=x-_,ce=Math.max(0,e-2*r),I=Math.max(0,t-2*r),R=[];if(k>0&&R.push(ce/k),K>0&&R.push(I/K),R.length===0)return()=>[i,o];let B=Math.min(...R),Ke=r+(ce-k*B)/2,xe=r+(I-K*B)/2;return(v,E)=>!Number.isFinite(v)||!Number.isFinite(E)?[i,o]:[Ke+(h(E)-m)*B,xe+(d(v)-_)*B]}function We(n,e){let t=n??[];if(!Ve(e))return 0;let r=Math.cos(e[0]*kt),s=0,i=1/0;return t.forEach((o,a)=>{if(!Ve(o))return;let l=o[0]-e[0],h=(o[1]-e[1])*r,d=h*h+l*l;d<i&&(i=d,s=a)}),s}function Dt(n,e,t){let r=Math.max(0,(n?.length??0)-1),s=a=>Math.min(r,Math.max(0,Math.round(a))),i=s(Number.isFinite(t)?t:0);if(e==null||!Number.isFinite(e))return{travelled:null,approach:null,rest:[0,r]};let o=s(e);return o<i?{travelled:[0,o],approach:[o,i],rest:[i,r]}:{travelled:[0,o],approach:null,rest:[Math.max(o,i),r]}}var Xe=320,Tt=180,mn=16,fn="5 4",gn=60,yn=180,$=n=>typeof n=="number"&&Number.isFinite(n);function _n(n,e,t){let r=n.tracking;if(r?.boarded)return{text:r.arrival?`${u.onBoard} \xB7 ${u.arrive} ${w(r.arrival,t)}`:u.onBoard,cancelled:!1};let s=(n.options??[]).filter(Boolean),i;if(r)i=r.departure??s.find(a=>a.departure)?.departure??null;else{let a=s.filter(l=>l.departure);if(X(s[0]))return{text:u.cancelled,cancelled:!0};if(i=a.find(l=>!X(l))?.departure??null,!i&&a.length>0)return{text:u.cancelled,cancelled:!0}}if(!i)return null;let o=r&&$(r.stops_away)?` \xB7 ${r.stops_away} ${u.stopsAway}`:"";return{text:`${U(i,e)} min${o}`,cancelled:!1}}function $n(n,e,t){let r=_n(n,e,t);return r?r.cancelled?c`<div class="answer leave-main" style="color:${f.red}">${r.text}</div>`:c`<div class="answer leave-main">${r.text}</div>`:le(n,e,t)}var Ye=n=>c`<div class="message map-note">${n}</div>`;function Ge(n,e,t,r,s,i,o){if(!e)return p;let a=n.slice(e[0],e[1]+1);return a.length<2?p:S`<polyline class=${t} points=${a.map(l=>l.join(",")).join(" ")}
    fill="none" stroke=${r} stroke-width=${s} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${i?fn:p}
    opacity=${o??p}></polyline>`}function vn(n,e,t){if(!n.updated||!Number.isFinite(new Date(n.updated).getTime()))return{chip:p,stale:!1};let r=Ie(n.updated,e);return r>=yn?{chip:c`<span class="gps-chip" style="color:${f.red}">${u.lastSeen} ${w(n.updated,t)}</span>`,stale:!0}:r>=gn?{chip:c`<span class="gps-chip" style="color:${f.grey}">${u.gps} ${bt(n.updated,e)} ${u.minAgo}</span>`,stale:!1}:{chip:c`<span class="gps-chip" style="color:var(--primary-text-color)">${u.gps} ${r} ${u.secAgo}</span>`,stale:!1}}function bn([n,e],t,r){let s=$(t)?S`<polygon class="bus-arrow" points="${n},${e-11} ${n-3.5},${e-6} ${n+3.5},${e-6}"
        fill=${f.red} transform="rotate(${t} ${n} ${e})"></polygon>`:p,i=r?S`<circle class="bus hollow" cx=${n} cy=${e} r="5" fill="none" stroke=${f.red} stroke-width="2"></circle>`:S`<circle class="bus" cx=${n} cy=${e} r="5" fill=${f.red}></circle>`;return S`${s}${i}`}function xn(n){return Math.min(Xe-30,Math.max(30,n))}function Mt(n,e,t){let r=oe(n);if(n.active===!1)return c`${r}${ze(n,e,t)}`;let s=$n(n,e,t);if(!(n.capabilities??[]).includes("vehicle_positions"))return c`${r}${s}${Ye(u.liveUnavailable)}`;let i=n.geometry,o=(Array.isArray(i?.points)?i.points:[]).filter(g=>Array.isArray(g)&&$(g[0])&&$(g[1]));if(!i||o.length<2)return c`${r}${s}${Ye(u.routeUnavailable)}`;let a=n.tracking??null,l=a?.vehicle&&$(a.vehicle.latitude)&&$(a.vehicle.longitude)?a.vehicle:null,h=(Array.isArray(a?.others)?a.others:[]).filter(g=>!!g&&$(g.latitude)&&$(g.longitude)),d=[...o,...l?[[l.latitude,l.longitude]]:[],...h.map(g=>[g.latitude,g.longitude])],m=Rt(d,Xe,Tt,mn),y=o.map(([g,b])=>m(g,b)),_=(Array.isArray(i.stops)?i.stops:[]).filter(Boolean),x=$(i.origin_index)?i.origin_index:-1,k=_[x],K=k&&$(k.latitude)&&$(k.longitude)?We(o,[k.latitude,k.longitude]):0,ce=l?We(o,[l.latitude,l.longitude]):null,I=Dt(o,ce,K),R=!!i.approximate,B=_.map((g,b)=>{if(!$(g.latitude)||!$(g.longitude))return p;let[J,z]=m(g.latitude,g.longitude);return b===x?S`<rect class="origin-stop" x=${J-3.5} y=${z-3.5} width="7" height="7" fill=${f.orange}></rect>`:b!==0&&b!==_.length-1?p:S`<circle class="stop" cx=${J} cy=${z} r="2.5" fill="var(--card-background-color, #fff)" stroke=${f.navy} stroke-width="1.2"></circle>`}),xe=[...new Set([0,x,_.length-1])].filter(g=>g>=0&&g<_.length).map(g=>{let b=_[g];if(!$(b.latitude)||!$(b.longitude))return p;let[J,z]=m(b.latitude,b.longitude);return S`<text class="stop-label" x=${xn(J)} y=${z>24?z-7:z+14}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${b.name??""}</text>`}),v=h.map(g=>{let[b,J]=m(g.latitude,g.longitude);return S`<circle class="other-bus" cx=${b} cy=${J} r="3.5" fill=${f.grey}></circle>`}),E=l?vn(l,e,t):{chip:p,stale:!1},Nt=l?bn(m(l.latitude,l.longitude),l.bearing??null,E.stale):p,Pt=R?S`<text class="approx-label" x=${Xe-4} y=${Tt-4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${u.approximate}</text>`:p;return c`${r}${s}
    <svg class="route" viewBox="0 0 320 180" width="100%" role="img" aria-label=${n.name??""}>
      ${Ge(y,I.travelled,"travelled",f.navy,2,R,.3)}
      ${Ge(y,I.rest,"rest",f.navy,2,R)}
      ${Ge(y,I.approach,"approach",f.orange,4,R)}
      ${B}${xe}${v}${Nt}${Pt}
    </svg>
    ${l?E.chip:Ye(u.liveFrom)}`}function Ot(n){let e=n.find(s=>s.active);if(e)return e;let t=s=>{let i=s.next_active?Date.parse(s.next_active):NaN;return Number.isNaN(i)?1/0:i},r=null;for(let s of n)(r===null||t(s)<t(r))&&(r=s);return r}var be=class{constructor(e,t,r,s){this._fetch=e;this._intervalMs=t;this._onData=r;this._onError=s;this._inFlight=!1;this._running=!1;this._visible=()=>document.visibilityState==="visible";this._onVisibility=()=>{!this._running||!this._visible()||(this._timer!==void 0&&clearInterval(this._timer),this._timerStart(),this._tick())}}start(){this._running||(this._running=!0,document.addEventListener("visibilitychange",this._onVisibility),this._timerStart(),this._visible()&&this._tick())}stop(){this._running=!1,document.removeEventListener("visibilitychange",this._onVisibility),this._timer!==void 0&&clearInterval(this._timer),this._timer=void 0}_timerStart(){this._timer=setInterval(()=>{this._visible()&&this._tick()},this._intervalMs)}async _tick(){if(!this._inFlight){this._inFlight=!0;try{let e=await this._fetch();this._running&&this._onData(e)}catch(e){this._running&&this._onError(e)}finally{this._inFlight=!1}}}};var An=2e4,Sn=3e4,wn={leave_by:3,journey:4,board:4,map:6},T=class extends C{constructor(){super(...arguments);this._subs={};this._now=new Date;this._showJourney=!1;this._pollers=new Map;this._toggleMap=()=>{this._showJourney=!this._showJourney}}connectedCallback(){super.connectedCallback(),this._startPolling()}disconnectedCallback(){super.disconnectedCallback(),this._stopPolling()}updated(t){t.has("hass")&&this.isConnected&&this._pollers.size===0&&this._startPolling()}_ids(){let t=this._config;return t?t.layout==="board"?t.board?[t.board]:[]:[...new Set(t.journeys??[])].slice(0,2):[]}_patch(t,r){let s=this._subs[t]??{error:!1,removed:!1};this._subs={...this._subs,[t]:{...s,...r}}}_startPolling(){if(!this.isConnected||!this.hass||!this._config)return;this._stopPolling();let t=this._config.layout==="board"?Sn:An;this._unsubscribeClock=gt(r=>{this._now=r});for(let r of this._ids()){let s=new be(()=>this.hass.callWS({type:"transit_commute/details",subentry_id:r}),t,i=>this._patch(r,{data:i,error:!1,removed:!1}),i=>{i?.code==="not_found"?(this._patch(r,{removed:!0,error:!1}),s.stop()):this._patch(r,{error:!0})});this._pollers.set(r,s),s.start()}}_stopPolling(){for(let t of this._pollers.values())t.stop();this._pollers.clear(),this._unsubscribeClock?.(),this._unsubscribeClock=void 0}setConfig(t){let r=t?.layout??"leave_by";if(r==="board"){if(!t.board)throw new Error(u.chooseBoard)}else if(!t?.journeys||t.journeys.length===0)throw new Error(u.chooseJourney);this._config={...t,layout:r},this._subs={},this._showJourney=!1,this.isConnected&&this._startPolling()}getCardSize(){return wn[this._config?.layout??"leave_by"]??3}static async getStubConfig(t){let r=[];try{r=(await t.callWS({type:"transit_commute/list"}))?.items??[]}catch{r=[]}let s=r.find(a=>a.type==="journey");if(!s){let a=r.find(l=>l.type==="board");return a?{layout:"board",board:a.subentry_id}:{layout:"leave_by",journeys:[]}}let i=[s.subentry_id],o=s.pair_id?r.find(a=>a.type==="journey"&&a.pair_id===s.pair_id&&a!==s):void 0;return o&&i.push(o.subentry_id),{layout:"leave_by",journeys:i}}static getConfigElement(){return document.createElement("transit-commute-card-editor")}_tappable(t,r,s){return c`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${r}</button>
      </div>
      <div class=${t} @click=${this._toggleMap}>${s}</div>`}_renderJourney(t,r,s){switch(this._config?.layout){case"journey":return qe(t,r,s);case"map":return this._showJourney?this._tappable("journey-tap",u.showMap,qe(t,r,s)):this._tappable("map-tap",u.showJourney,Mt(t,r,s));default:return wt(t,r,s)}}_renderBoard(t,r,s){return Et(t,r,s,this._config?.max_departures??8)}_body(){let t=this._config,r=this._ids(),s=r.map(d=>this._subs[d]).filter(d=>!!d),i=s.filter(d=>!d.removed);if(r.length>0&&s.length===r.length&&i.length===0)return c`<div class="message">${u.removed}</div>`;let o=i.some(d=>d.error),a=o?c`<span class="chip" style="background:${f.grey}">${u.connectionLost}</span>`:p,l=this.hass,h;try{if(l)if(t.layout==="board"){let d=i[0]?.data;d&&d.type==="board"&&(h=this._renderBoard(d,this._now,l))}else{let d=i.map(y=>y.data).filter(y=>!!y&&y.type==="journey"),m=Ot(d);m&&(h=this._renderJourney(m,this._now,l))}}catch{h=void 0}if(!h){let d=o?u.unreachable:u.loading;return c`<div class="title">${u.title}</div><div class="message">${d}</div>`}return c`${a}${h}`}render(){return this._config?c`<ha-card>${this._body()}
      <div class="attribution">${u.attribution}</div></ha-card>`:p}};T.styles=yt,A([fe({attribute:!1})],T.prototype,"hass",2),A([L()],T.prototype,"_config",2),A([L()],T.prototype,"_subs",2),A([L()],T.prototype,"_now",2),A([L()],T.prototype,"_showJourney",2);customElements.get("transit-commute-card")||customElements.define("transit-commute-card",T);window.customCards=window.customCards||[];window.customCards.some(n=>n.type==="transit-commute-card")||window.customCards.push({type:"transit-commute-card",name:"Transit Commute",description:"Leave-by, journey, departure board and live map",preview:!0});export{T as TransitCommuteCard};
