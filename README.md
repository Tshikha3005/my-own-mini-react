# Mini React - A React Implementation from Scratch

A fully functional React-like library built entirely from scratch, featuring Virtual DOM, diffing algorithm, and reconciliation without external dependencies.

## 🎯 Core Features

### 1. **Virtual DOM**

- Lightweight JavaScript representation of the actual DOM
- Each element is a fiber object containing:
  - `type`: HTML tag or component function
  - `props`: Component properties and children
  - `dom`: Reference to actual DOM node
  - `alternate`: Reference to previous version for diffing

### 2. **Diffing Algorithm**

- Compares old and new Virtual DOM trees
- Only processes differences between versions
- Three main operations:
  - **PLACEMENT**: New elements added
  - **UPDATE**: Existing elements modified
  - **DELETION**: Elements removed

### 3. **Reconciliation**

- Applies changes to the actual DOM
- Uses fiber architecture for incremental rendering
- `requestIdleCallback` for non-blocking updates
- Efficient DOM manipulation with minimal reflows

### 4. **Hooks System**

- `useState`: State management (similar to React)
- `useEffect`: Side effects handling
- Closure-based hook storage per component

## 📁 File Structure

```
my-own-mini-react/
├── sample-react.js      # Core Mini React library
├── index.html           # Demo with examples
└── README.md            # This file
```

## 🔧 Core API

### `createElement(type, props, ...children)`

Creates a Virtual DOM element.

```javascript
// HTML element
const div = MiniReact.createElement("div", { className: "container" }, "Hello");

// Component
const MyComponent = () => MiniReact.createElement("div", null, "Component");
const element = MiniReact.createElement(MyComponent, null);
```

### `render(element, container)`

Renders a Virtual DOM element into a DOM container.

```javascript
MiniReact.render(
  MiniReact.createElement(App, null),
  document.getElementById("root"),
);
```

### `useState(initialValue)`

Manages component state. Returns `[state, setState]`.

```javascript
const Counter = () => {
  const [count, setCount] = MiniReact.useState(0);

  return MiniReact.createElement(
    "button",
    { onClick: () => setCount(count + 1) },
    `Count: ${count}`,
  );
};
```

### `useEffect(callback, deps)`

Runs side effects. Dependency array controls when effect runs.

```javascript
const Component = () => {
  MiniReact.useEffect(() => {
    console.log("Component mounted or deps changed");
  }, []);

  return MiniReact.createElement("div", null, "Hello");
};
```

## 🔄 How It Works

### 1. **Rendering Phase**

```
Input: Virtual Element
  ↓
createElement() creates VDOM tree
  ↓
render() initializes work
  ↓
requestIdleCallback starts workLoop
```

### 2. **Work Loop**

```
For each fiber:
  ├─ Create DOM node (if needed)
  ├─ Process props and children
  ├─ Build fiber tree (depth-first)
  └─ Return next unit of work
```

### 3. **Reconciliation Phase**

```
Compare old fiber tree with new tree:
  ├─ Same type? → UPDATE
  ├─ New element? → PLACEMENT
  ├─ Old removed? → DELETION
  └─ Record effectTag
```

### 4. **Commit Phase**

```
Walk fiber tree and apply changes:
  ├─ Apply deletions first
  ├─ Create new DOM nodes
  ├─ Update existing nodes
  └─ Append to parent
```

## 📊 Algorithm Deep Dive

### Fiber Architecture

Each fiber represents a unit of work:

```javascript
{
  type: 'div' | MyComponent,           // Element type
  props: { children: [...], ...},      // Properties
  dom: HTMLElement | null,             // Actual DOM node
  parent: Fiber | null,                // Parent fiber
  child: Fiber | null,                 // First child
  sibling: Fiber | null,               // Next sibling
  alternate: Fiber | null,             // Previous version
  effectTag: 'PLACEMENT' | 'UPDATE' | 'DELETION'  // Change type
}
```

### Diffing Algorithm (Reconciliation)

```javascript
function reconcileChildren(wipFiber, elements) {
  let oldFiber = wipFiber.alternate?.child;

  for each element:
    if (oldFiber?.type === element.type) {
      // UPDATE: reuse DOM, update props
      create fiber with effectTag="UPDATE"
    } else if (element) {
      // PLACEMENT: new element
      create fiber with effectTag="PLACEMENT"
    }

    if (oldFiber && type changed) {
      // DELETION: remove old
      mark oldFiber with effectTag="DELETION"
    }
}
```

### Commit Phase

```javascript
function commitWork(fiber) {
  switch (fiber.effectTag) {
    case "PLACEMENT":
      domParent.appendChild(fiber.dom);
      break;
    case "UPDATE":
      updateDom(fiber.dom, oldProps, newProps);
      break;
    case "DELETION":
      domParent.removeChild(fiber.dom);
  }

  commitWork(fiber.child);
  commitWork(fiber.sibling);
}
```

## 🎨 Event Handling

Events are attached directly to DOM elements:

```javascript
// onClick, onChange, onInput, etc.
const button = MiniReact.createElement(
  "button",
  { onClick: (e) => console.log("clicked") },
  "Click me",
);

// Event listeners are added/removed during DOM updates
// Old listeners removed, new ones added
```

## 🪝 Hook System

### useState Implementation

- Stores state in a hook array per component
- Each hook has an index tied to call order
- `setState` triggers a re-render

### useEffect Implementation

- Stores dependency array with hook
- Compares deps to detect changes
- Runs effect when deps change

⚠️ **Rules of Hooks**:

- Always call hooks at the top level
- Call hooks in the same order each render
- Don't call hooks inside loops/conditions

## ✨ Features Demonstrated

### Example 1: Counter

```javascript
const Counter = () => {
  const [count, setCount] = MiniReact.useState(0);
  return MiniReact.createElement(
    "button",
    { onClick: () => setCount(count + 1) },
    `Count: ${count}`,
  );
};
```

### Example 2: Todo List

- Add, toggle, and delete todos
- Demonstrates state updates with arrays
- Event handling with input fields

### Example 3: Conditional Rendering

- Elements conditionally included in children array
- Maps arrays to Virtual elements

## 🚀 Performance Optimizations

1. **Incremental Rendering**: Uses `requestIdleCallback` to render during browser idle time
2. **Minimal DOM Operations**: Only updates changed properties
3. **Efficient Diffing**: Compares only by type, not complex object comparison
4. **Fiber Architecture**: Allows interruption and resumption of work

## 🔍 Debugging Tips

1. **Open DevTools Elements tab** to see real-time DOM updates
2. **Console logs** in reconciliation phase show fiber changes
3. **Check fiber object** on DOM element: `element.__fiber`
4. **Trace effectTags**: PLACEMENT, UPDATE, DELETION

## 📚 Learning Path

1. **Basic Rendering**: Start with `createElement` and `render`
2. **Virtual DOM**: Understand fiber tree structure
3. **Diffing**: Learn how old and new trees are compared
4. **Reconciliation**: See how changes map to DOM operations
5. **Hooks**: Implement state management
6. **Performance**: Optimize with batching and scheduling

## 🎓 Concepts Explained

### Virtual DOM

A lightweight JavaScript representation that acts as a middleman between your code and the actual DOM. Allows efficient diffing and batched updates.

### Diffing

Process of comparing two versions of the Virtual DOM to identify what changed. Minimizes actual DOM operations.

### Reconciliation

Process of applying identified changes to the actual DOM. Updates properties, adds/removes nodes.

### Fiber

A small unit of work that can be paused and resumed. Enables non-blocking rendering.

## 🐛 Known Limitations

1. No Fragment support (`<>...</>`)
2. No Portals
3. Simple hook rules (must call in same order)
4. No memo, lazy, or Suspense
5. Basic key prop support (comparison by type only)

## 🔗 Comparison with React

| Feature          | Mini React                   | React          |
| ---------------- | ---------------------------- | -------------- |
| Virtual DOM      | ✅                           | ✅             |
| Diffing          | ✅ (simple)                  | ✅ (advanced)  |
| Reconciliation   | ✅                           | ✅             |
| Hooks            | ✅ (basic)                   | ✅ (extended)  |
| Async Rendering  | ✅ (via requestIdleCallback) | ✅ (Scheduler) |
| Bundle Size      | ~3KB                         | ~40KB          |
| Error Boundaries | ❌                           | ✅             |
| Context API      | ❌                           | ✅             |
| Suspense         | ❌                           | ✅             |

## 💡 Extensions You Could Build

- **Context API**: Global state management
- **Custom Hooks**: useCallback, useMemo, useRef
- **Error Boundaries**: Error handling
- **Fragments**: `<>...</>` support
- **Portals**: Render outside DOM hierarchy
- **Concurrent Features**: Priority-based rendering

## 🏁 Getting Started

1. Open `index.html` in your browser
2. See live examples of counter and todo app
3. Open DevTools to inspect DOM changes
4. Modify components to experiment
5. Check `sample-react.js` to understand implementation

---

**Built with ❤️ to understand React internals**
