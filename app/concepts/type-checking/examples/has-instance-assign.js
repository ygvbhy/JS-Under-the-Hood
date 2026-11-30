function Any() {}
Any[Symbol.hasInstance] = () => true;
console.log({} instanceof Any, Object.hasOwn(Any, Symbol.hasInstance));
const desc = Object.getOwnPropertyDescriptor(Function.prototype, Symbol.hasInstance);
console.log(desc.writable, desc.configurable, typeof desc.value);
function Some() {}
Object.defineProperty(Some, Symbol.hasInstance, { value: () => true });
console.log({} instanceof Some, Object.hasOwn(Some, Symbol.hasInstance));
