/**
 * Mini React - A lightweight React implementation from scratch
 * Includes: Virtual DOM, Diffing Algorithm, and Reconciliation
 */

// ============================================================================
// VIRTUAL DOM & FIBER ARCHITECTURE
// ============================================================================

/**
 * Creates a Virtual DOM element (similar to React.createElement)
 * @param {string|function} type - HTML tag name or Component function
 * @param {object} props - Properties including children
 * @param {...any} children - Child elements
 * @returns {object} Virtual DOM element
 */
function createElement(type, props, ...children) {
  return {
    type,
    props: {
      ...props,
      children: children.map((child) =>
        typeof child === "object" ? child : createTextElement(child),
      ),
    },
  };
}

/**
 * Creates a text node in Virtual DOM
 */
function createTextElement(text) {
  return {
    type: "TEXT_ELEMENT",
    props: {
      nodeValue: text,
      children: [],
    },
  };
}

// ============================================================================
// RENDER & SCHEDULING
// ============================================================================

let nextUnitOfWork = null;
let currentRoot = null;
let wipRoot = null; // Work In Progress Root
let deletions = [];

/**
 * Main render function - Initiates the render pipeline
 * @param {object} element - Virtual DOM element to render
 * @param {HTMLElement} container - DOM container
 */
function render(element, container) {
  console.log("[MiniReact] Render called with element:", element);

  wipRoot = {
    dom: container,
    props: {
      children: [element],
    },
    alternate: currentRoot, // Link to previous render
  };

  deletions = [];
  nextUnitOfWork = wipRoot;

  console.log("[MiniReact] Starting render cycle...");
  // Schedule work - use setTimeout if requestIdleCallback not available
  if (typeof requestIdleCallback !== "undefined") {
    requestIdleCallback(workLoop);
  } else {
    setTimeout(workLoop, 0);
  }
}

/**
 * Work loop - Processes fiber work incrementally
 */
function workLoop(deadline) {
  let shouldYield = false;

  while (nextUnitOfWork && !shouldYield) {
    console.log("[MiniReact] Processing unit of work:", nextUnitOfWork.type);
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork);
    shouldYield = deadline && deadline.timeRemaining() < 1;
  }

  // All work is done, commit to DOM
  if (!nextUnitOfWork && wipRoot) {
    console.log("[MiniReact] All work done, committing to DOM");
    commitRoot();
  } else if (nextUnitOfWork) {
    console.log(
      "[MiniReact] More work remaining, scheduling next idle callback",
    );
    if (typeof requestIdleCallback !== "undefined") {
      requestIdleCallback(workLoop);
    } else {
      setTimeout(workLoop, 0);
    }
  }
}

/**
 * Performs work on a single fiber
 */
function performUnitOfWork(fiber) {
  const isFunctionComponent = typeof fiber.type === "function";

  console.log(
    "[MiniReact] performUnitOfWork - type:",
    fiber.type,
    "isFunction:",
    isFunctionComponent,
    "hasDom:",
    !!fiber.dom,
  );

  // Process component if function
  if (isFunctionComponent) {
    setupFunctionComponent();
    // Call the function component to get the rendered element
    const elements = [fiber.type(fiber.props)];
    console.log("[MiniReact] Function component rendered:", elements);
    reconcileChildren(fiber, elements);
  } else {
    // For DOM elements, create the DOM node if it doesn't exist
    // (but not for the root fiber - it already has a dom which is the container)
    if (!fiber.dom && fiber.type !== undefined) {
      fiber.dom = createDom(fiber);
      console.log(
        "[MiniReact] Created DOM node for",
        fiber.type,
        ":",
        fiber.dom,
      );
    }
    // Reconcile children
    if (fiber.props && fiber.props.children) {
      reconcileChildren(fiber, fiber.props.children);
    }
  }

  // Return next unit of work (depth-first traversal)
  if (fiber.child) {
    return fiber.child;
  }

  let nextFiber = fiber;
  while (nextFiber) {
    if (nextFiber.sibling) {
      return nextFiber.sibling;
    }
    nextFiber = nextFiber.parent;
  }
}

// ============================================================================
// RECONCILIATION & DIFFING ALGORITHM
// ============================================================================

/**
 * Core reconciliation algorithm
 * Diffs old and new children and creates/updates fibers
 */
function reconcileChildren(wipFiber, elements) {
  let index = 0;
  let oldFiber = wipFiber.alternate && wipFiber.alternate.child;
  let prevSibling = null;

  while (index < elements.length || oldFiber) {
    const element = elements[index];
    let newFiber = null;

    // Compare old and new
    const sameType = oldFiber && element && oldFiber.type === element.type;

    if (sameType) {
      // UPDATE - same type
      newFiber = {
        type: oldFiber.type,
        props: element.props,
        dom: oldFiber.dom,
        parent: wipFiber,
        alternate: oldFiber,
        effectTag: "UPDATE",
      };
    }

    if (element && !sameType) {
      // PLACEMENT - new element
      newFiber = {
        type: element.type,
        props: element.props,
        dom: null,
        parent: wipFiber,
        alternate: null,
        effectTag: "PLACEMENT",
      };
    }

    if (oldFiber && !sameType) {
      // DELETION - old element removed
      oldFiber.effectTag = "DELETION";
      deletions.push(oldFiber);
    }

    if (oldFiber) {
      oldFiber = oldFiber.sibling;
    }

    if (index === 0) {
      wipFiber.child = newFiber;
    } else if (element) {
      prevSibling.sibling = newFiber;
    }

    prevSibling = newFiber;
    index++;
  }
}

// ============================================================================
// DOM OPERATIONS
// ============================================================================

/**
 * Creates actual DOM nodes from fibers
 */
function createDom(fiber) {
  const dom =
    fiber.type === "TEXT_ELEMENT"
      ? document.createTextNode("")
      : document.createElement(fiber.type);

  updateDom(dom, {}, fiber.props);
  return dom;
}

/**
 * Updates DOM properties and attributes
 */
function updateDom(dom, prevProps, nextProps) {
  // Special handling for text nodes
  if (dom.nodeType === 3) {
    // TEXT_NODE
    dom.nodeValue = nextProps.nodeValue;
    return;
  }

  const isEvent = (key) => key.startsWith("on");
  const isProperty = (key) =>
    key !== "children" && !isEvent(key) && key !== "nodeValue";
  const isNew = (prev, next) => (key) => prev[key] !== next[key];
  const isGone = (prev, next) => (key) => !(key in next);

  // Remove old event listeners
  Object.keys(prevProps)
    .filter(isEvent)
    .filter((key) => !(key in nextProps) || isNew(prevProps, nextProps)(key))
    .forEach((name) => {
      const eventType = name.toLowerCase().substring(2);
      dom.removeEventListener(eventType, prevProps[name]);
    });

  // Remove old properties
  Object.keys(prevProps)
    .filter(isProperty)
    .filter(isGone(prevProps, nextProps))
    .forEach((name) => {
      dom[name] = "";
    });

  // Set new properties
  Object.keys(nextProps)
    .filter(isProperty)
    .filter(isNew(prevProps, nextProps))
    .forEach((name) => {
      dom[name] = nextProps[name];
    });

  // Add new event listeners
  Object.keys(nextProps)
    .filter(isEvent)
    .filter(isNew(prevProps, nextProps))
    .forEach((name) => {
      const eventType = name.toLowerCase().substring(2);
      dom.addEventListener(eventType, nextProps[name]);
    });
}

/**
 * Commits all changes to the DOM
 * Applies effect tags and mounts/updates DOM nodes
 */
function commitRoot() {
  // Handle deletions first
  deletions.forEach(commitWork);

  // Commit the entire tree
  commitWork(wipRoot.child);

  currentRoot = wipRoot;
  wipRoot = null;
}

/**
 * Recursively commits fiber changes to actual DOM
 */
function commitWork(fiber) {
  if (!fiber) {
    return;
  }

  // Find parent DOM node (skip function components)
  let domParentFiber = fiber.parent;
  while (domParentFiber && !domParentFiber.dom) {
    domParentFiber = domParentFiber.parent;
  }
  const domParent = domParentFiber.dom;

  if (fiber.effectTag === "PLACEMENT" && fiber.dom != null) {
    domParent.appendChild(fiber.dom);
  } else if (fiber.effectTag === "UPDATE" && fiber.dom != null) {
    updateDom(fiber.dom, fiber.alternate.props, fiber.props);
  } else if (fiber.effectTag === "DELETION") {
    commitDeletion(fiber, domParent);
  }

  commitWork(fiber.child);
  commitWork(fiber.sibling);
}

/**
 * Removes DOM nodes recursively
 */
function commitDeletion(fiber, domParent) {
  if (fiber.dom) {
    domParent.removeChild(fiber.dom);
  } else {
    commitDeletion(fiber.child, domParent);
  }
}

// ============================================================================
// HOOKS - STATE MANAGEMENT
// ============================================================================

let componentHooks = [];
let hookIndex = 0;

/**
 * useState Hook - Manage component state
 * @param {any} initialValue - Initial state value
 * @returns {array} [state, setState]
 */
function useState(initialValue) {
  const hooks = componentHooks;
  const index = hookIndex;

  // Initialize hook if needed
  hooks[index] = hooks[index] || {
    state: typeof initialValue === "function" ? initialValue() : initialValue,
  };

  const setState = (updatedValue) => {
    const hook = hooks[index];
    hook.state =
      typeof updatedValue === "function"
        ? updatedValue(hook.state)
        : updatedValue;

    // Trigger re-render
    wipRoot = {
      dom: currentRoot.dom,
      props: currentRoot.props,
      alternate: currentRoot,
    };
    nextUnitOfWork = wipRoot;
    deletions = [];
    requestIdleCallback(workLoop);
  };

  const state = hooks[index].state;
  hookIndex++;

  return [state, setState];
}

/**
 * useEffect Hook - Run side effects
 * @param {function} callback - Effect function
 * @param {array} deps - Dependency array
 */
function useEffect(callback, deps) {
  const hooks = componentHooks;
  const index = hookIndex;

  const hook = hooks[index] || {
    deps: [],
  };

  const hasNoDeps = !deps;
  const hasChangedDeps = hook.deps
    ? !deps.every((el, i) => el === hook.deps[i])
    : true;

  if (hasNoDeps || hasChangedDeps) {
    callback();
    hook.deps = deps;
  }

  hooks[index] = hook;
  hookIndex++;
}

/**
 * Setup for function component execution
 */
function setupFunctionComponent() {
  componentHooks = [];
  hookIndex = 0;
}

// ============================================================================
// EXPORT MINI REACT API
// ============================================================================

const MiniReact = {
  createElement,
  render,
  useState,
  useEffect,
};

// Example usage (uncomment to test):
/*
const Counter = () => {
  const [count, setCount] = MiniReact.useState(0);

  return MiniReact.createElement(
    "div",
    { style: "text-align: center; padding: 20px;" },
    MiniReact.createElement("h1", null, `Count: ${count}`),
    MiniReact.createElement(
      "button",
      {
        onClick: () => setCount(count + 1),
        style: "padding: 10px 20px; font-size: 16px; cursor: pointer;",
      },
      "Increment"
    )
  );
};

MiniReact.render(
  MiniReact.createElement(Counter, null),
  document.getElementById("root")
);
*/

// Export for use in other modules
if (typeof module !== "undefined" && module.exports) {
  module.exports = MiniReact;
}

// Make MiniReact available globally in the browser
if (typeof window !== "undefined") {
  window.MiniReact = MiniReact;
}
