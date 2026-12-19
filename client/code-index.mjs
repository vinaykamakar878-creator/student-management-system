import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "@babel/parser";
import traverseModule from "@babel/traverse";

const traverse = traverseModule.default ?? traverseModule;
const ignoredDirectories = new Set(["node_modules", "dist", "learning"]);
const arrayMethods = new Set(["map", "filter", "find", "reduce", "some", "every", "sort"]);
const modelMethods = new Set(["create", "find", "findOne", "findById", "findByIdAndUpdate", "findByIdAndDelete"]);

const descriptions = {
  const: ["JavaScript", "const", "Declares a binding that cannot be reassigned.", "It keeps a binding stable while the application runs."],
  let: ["JavaScript", "let", "Declares a block-scoped, reassignable binding.", "It allows a value to change within its block."],
  var: ["JavaScript", "var", "Declares a function-scoped binding.", "It creates a binding whose scope differs from let and const."],
  arrow: ["JavaScript", "Arrow functions", "A concise syntax for defining a function.", "They are useful for callbacks and short transformations."],
  function: ["JavaScript", "Normal functions", "A function declaration or expression defines reusable behavior.", "Named functions organize application behavior."],
  template: ["JavaScript", "Template literals", "Strings can include expressions using ${...}.", "They combine text with application values."],
  objectDestructuring: ["JavaScript", "Object destructuring", "Extracts named properties into bindings.", "It makes the properties used by a function explicit."],
  arrayDestructuring: ["JavaScript", "Array destructuring", "Extracts values by array position.", "It assigns returned values to meaningful names."],
  spread: ["JavaScript", "Spread operator", "Expands array or object values.", "It expands values into arrays, objects, or function arguments."],
  rest: ["JavaScript", "Rest syntax", "Collects remaining values into an array or object.", "It collects values that are not named individually."],
  classes: ["JavaScript", "Classes", "Classes define a blueprint for objects.", "They group related data and behavior."],
  objects: ["JavaScript", "Objects", "Objects group named properties and values.", "They represent student data, configuration, and responses."],
  map: ["JavaScript", "Array map()", "Creates an array by transforming each element.", "It turns existing values into a new representation."],
  filter: ["JavaScript", "Array filter()", "Creates an array containing matching elements.", "It selects records without mutating the original array."],
  find: ["JavaScript", "Array find()", "Returns the first matching array element, or undefined.", "It locates a matching item."],
  reduce: ["JavaScript", "Array reduce()", "Combines array elements into one accumulated value.", "It summarizes a collection."],
  some: ["JavaScript", "Array some()", "Checks whether at least one array element matches.", "It answers an existence question."],
  every: ["JavaScript", "Array every()", "Checks whether all array elements match.", "It validates a condition across a collection."],
  sort: ["JavaScript", "Array sort()", "Sorts an array in place.", "It orders items for subsequent use."],
  callbacks: ["Asynchronous JavaScript", "Callbacks", "Functions passed to other functions for later use.", "They supply behavior to event handlers and other operations."],
  promises: ["Asynchronous JavaScript", "Promises", "A promise represents a value that may be available later.", "It coordinates an asynchronous result."],
  then: ["Asynchronous JavaScript", "Promise then()", "then() handles a fulfilled promise.", "It schedules the next step after an asynchronous result."],
  catch: ["Asynchronous JavaScript", "Promise catch()", "catch() handles a rejected promise.", "It provides a way to respond to asynchronous failures."],
  finally: ["Asynchronous JavaScript", "Promise finally()", "finally() runs after a promise settles.", "It handles cleanup after success or failure."],
  async: ["Asynchronous JavaScript", "async/await", "Async functions return promises and await pauses within them.", "It keeps asynchronous flows readable."],
  tryCatch: ["Asynchronous JavaScript", "try/catch", "Handles errors thrown by code in a try block.", "It reports failures rather than treating them as successful results."],
  fetch: ["Asynchronous JavaScript", "Fetch API", "The Fetch API makes HTTP requests and returns promises.", "It connects code to an HTTP endpoint."],
  jsx: ["React", "JSX", "JSX describes elements with JavaScript expressions.", "It composes the visible interface."],
  components: ["React", "Components and composition", "Components combine reusable UI pieces.", "They divide the student interface into understandable parts."],
  props: ["React", "Props", "Props pass values and callbacks into a component.", "They connect a parent component to its children."],
  controlled: ["React", "Controlled components", "A controlled input receives its value and change handler from React.", "It keeps form fields synchronized with component state."],
  useState: ["React", "useState", "useState stores a component value between renders.", "It updates the interface when application state changes."],
  useEffect: ["React", "useEffect", "useEffect synchronizes a component with an external system.", "It runs work connected to the component lifecycle."],
  useRef: ["React", "useRef", "useRef stores a mutable value across renders.", "It retains information without causing a render."],
  event: ["React", "Event handling", "JSX event props connect a user action to a function.", "They let students interact with the form and table."],
  conditional: ["React", "Conditional rendering", "An expression chooses whether or what to render.", "It displays the interface appropriate to the current state."],
  lists: ["React", "List rendering", "React can render elements produced from an array.", "It displays each student as a table row."],
  modules: ["Node.js", "ES modules", "Imports and exports share code between modules.", "They separate backend responsibilities into files."],
  environment: ["Node.js", "Environment variables", "Environment variables provide configuration outside source code.", "They configure the server without embedding credentials."],
  express: ["Express", "Express application", "Express creates an application to handle HTTP requests.", "It provides the backend HTTP interface."],
  routes: ["Express", "Routes and HTTP methods", "A route associates an HTTP method and path with a handler.", "It maps student requests to controller functions."],
  middleware: ["Express", "Middleware", "Middleware runs as requests pass through the Express application.", "It prepares or handles requests before later handlers."],
  cors: ["Express", "CORS", "CORS controls which browser origins may access a server.", "The middleware enables cross-origin browser requests."],
  request: ["Express", "Request data", "Express exposes request parameters, query values, and body data.", "Controllers use this data to process student requests."],
  params: ["Express", "Route parameters", "Route parameters capture parts of a URL.", "A handler reads the values supplied in the route."],
  query: ["Express", "Query parameters", "Query parameters are values in a URL's query string.", "A handler reads optional request filters."],
  body: ["Express", "Request body", "The request body carries submitted data.", "A handler reads the data sent by the client."],
  status: ["Express", "HTTP status codes", "An HTTP status code describes a response outcome.", "The controller communicates success or failure to the client."],
  validation: ["Express", "Input validation", "Validation checks whether supplied data meets requirements.", "It prevents invalid student requests from reaching database operations."],
  controllers: ["Express", "Controllers", "Controllers translate HTTP requests into application operations.", "They return status codes and responses to clients."],
  services: ["Express", "Services", "Services hold operations used by controllers.", "They keep database operations separate from HTTP responses."],
  schema: ["MongoDB", "Mongoose schemas", "A schema describes the shape and rules for documents.", "It defines the fields accepted for a student."],
  model: ["MongoDB", "Mongoose models", "A model provides operations for a MongoDB collection.", "It connects the student schema to database queries."],
  database: ["MongoDB", "Mongoose database operations", "Model methods create, read, update, and delete documents.", "The service uses them to manage student records."],
  ...Object.fromEntries([...modelMethods].map((name) => [
    `model-${name}`,
    ["MongoDB", `Mongoose ${name}()`, `The Mongoose model ${name}() method performs a database operation.`, "The service calls the model to manage student records."],
  ])),
};

function functionName(path) {
  for (let current = path; current; current = current.parentPath) {
    if (current.isFunctionDeclaration() && current.node.id) return current.node.id.name;
    if ((current.isArrowFunctionExpression() || current.isFunctionExpression()) &&
        current.parentPath?.isVariableDeclarator() && current.parentPath.node.id.type === "Identifier") {
      return current.parentPath.node.id.name;
    }
    if (current.isObjectMethod() && current.node.key.type === "Identifier") return current.node.key.name;
  }
  return "module scope";
}

function importedFrom(path, name, source, importedName = name) {
  const binding = path.scope.getBinding(name);
  if (!binding?.path.isImportSpecifier() && !binding?.path.isImportDefaultSpecifier()) return false;
  const declaration = binding.path.parentPath.node;
  if (declaration.source.value !== source) return false;
  return binding.path.isImportDefaultSpecifier() || binding.path.node.imported.name === importedName;
}

function memberName(node) {
  if (node.type !== "MemberExpression" || node.computed || node.property.type !== "Identifier") return null;
  return node.property.name;
}

function reactHook(callee) {
  const hooks = ["useState", "useEffect", "useRef"];
  if (callee.isIdentifier()) {
    const binding = callee.scope.getBinding(callee.node.name);
    if (binding?.path.isImportSpecifier() && binding.path.parentPath.node.source.value === "react") {
      const imported = binding.path.node.imported.name;
      return hooks.includes(imported) ? imported : null;
    }
  }
  if (callee.isMemberExpression() && hooks.includes(memberName(callee.node))) {
    const receiver = callee.get("object");
    const binding = receiver.isIdentifier() && receiver.scope.getBinding(receiver.node.name);
    if ((binding?.path.isImportDefaultSpecifier() || binding?.path.isImportNamespaceSpecifier()) &&
        binding.path.parentPath.node.source.value === "react") {
      return memberName(callee.node);
    }
  }
  return null;
}

function isArray(path, seen = new Set()) {
  if (!path?.node || seen.has(path.node)) return false;
  seen.add(path.node);
  if (path.isArrayExpression()) return true;
  if (path.isIdentifier()) {
    const binding = path.scope.getBinding(path.node.name);
    if (!binding) return false;
    if (!binding.constant) return false;
    let declaration = binding.path;
    if (declaration.isIdentifier()) declaration = declaration.findParent((item) => item.isVariableDeclarator() || item.isFunction());
    if (declaration?.isVariableDeclarator()) {
      const init = declaration.get("init");
      if (declaration.node.id.type === "ArrayPattern" && init.isCallExpression() &&
          reactHook(init.get("callee")) === "useState" && init.get("arguments.0")?.isArrayExpression()) return true;
      if (isArray(init, seen)) return true;
    }
    if (binding.kind === "param") {
      const fn = binding.path.isFunction() ? binding.path : binding.path.getFunctionParent();
      const call = fn?.parentPath;
      if (fn?.node.params[0]?.type === "Identifier" && fn.node.params[0].name === path.node.name &&
          call?.isCallExpression() && call.get("callee").isIdentifier()) {
        const setter = call.node.callee.name;
        const setterBinding = call.scope.getBinding(setter);
        const declarator = setterBinding?.path.isVariableDeclarator()
          ? setterBinding.path
          : setterBinding?.path.findParent((item) => item.isVariableDeclarator());
        const id = declarator?.node.id;
        const init = declarator?.get("init");
        if (id?.type === "ArrayPattern" && id.elements[1]?.name === setter &&
            init?.isCallExpression() && reactHook(init.get("callee")) === "useState" &&
            init.get("arguments.0")?.isArrayExpression()) return true;
      }
    }
    const program = path.findParent((item) => item.isProgram());
    let checked = false;
    program?.traverse({
      CallExpression(candidate) {
        const callee = candidate.get("callee");
        const negation = candidate.parentPath;
        const guard = negation?.parentPath;
        const body = guard?.get("consequent");
        const block = guard?.parentPath;
        const useStatement = path.findParent((item) => item.parentPath === block);
        const throws = body?.isThrowStatement() ||
          (body?.isBlockStatement() && body.get("body.0")?.isThrowStatement());
        if (negation?.isUnaryExpression({ operator: "!" }) && guard?.isIfStatement() && throws &&
            block?.isBlockStatement() && useStatement && guard.key < useStatement.key &&
            callee.isMemberExpression() && callee.get("object").isIdentifier({ name: "Array" }) &&
            !candidate.scope.getBinding("Array") &&
            memberName(callee.node) === "isArray" && candidate.get("arguments.0")?.isIdentifier({ name: path.node.name }) &&
            candidate.scope.getBinding(path.node.name) === binding) checked = true;
      },
    });
    return checked;
  }
  if (path.isCallExpression()) {
    const callee = path.get("callee");
    if (callee.isMemberExpression() && ["map", "filter"].includes(memberName(callee.node))) {
      return isArray(callee.get("object"), seen);
    }
  }
  return false;
}

function isModel(path, modelFiles, file) {
  if (!path.isIdentifier()) return false;
  const binding = path.scope.getBinding(path.node.name);
  if (!binding?.path.isImportDefaultSpecifier()) return false;
  const source = binding.path.parentPath.node.source.value;
  if (!source.startsWith(".")) return false;
  return modelFiles.has(pathModuleResolve(file, source));
}

function isPromise(path, seen = new Set()) {
  if (!path?.node || seen.has(path.node)) return false;
  seen.add(path.node);
  if (path.isNewExpression() && path.get("callee").isIdentifier({ name: "Promise" }) &&
      !path.scope.getBinding("Promise")) return true;
  if (path.isIdentifier()) {
    const binding = path.scope.getBinding(path.node.name);
    return binding?.path.isVariableDeclarator() ? isPromise(binding.path.get("init"), seen) : false;
  }
  if (!path.isCallExpression()) return false;
  const callee = path.get("callee");
  if (callee.isIdentifier({ name: "fetch" }) && !path.scope.getBinding("fetch")) return true;
  if (callee.isIdentifier()) {
    const binding = callee.scope.getBinding(callee.node.name);
    if (binding?.path.isFunctionDeclaration() && binding.path.node.async) return true;
  }
  if (callee.isMemberExpression()) {
    const receiver = callee.get("object");
    const method = memberName(callee.node);
    if (receiver.isIdentifier({ name: "Promise" }) && !path.scope.getBinding("Promise") &&
        ["resolve", "reject", "all", "allSettled", "race", "any"].includes(method)) return true;
    if (["then", "catch", "finally"].includes(method)) return isPromise(receiver, seen);
  }
  return false;
}

function pathModuleResolve(file, source) {
  return path.posix.normalize(path.posix.join(path.posix.dirname(file), source));
}

function isExpressReceiver(receiver) {
  if (!receiver.isIdentifier()) return false;
  const binding = receiver.scope.getBinding(receiver.node.name);
  const declaration = binding?.path.isVariableDeclarator() ? binding.path : null;
  const init = declaration?.get("init");
  if (!init?.isCallExpression() || !init.get("callee").isIdentifier()) return false;
  const name = init.node.callee.name;
  return importedFrom(init, name, "express", "Router");
}

export function analyzeSources(files) {
  const parsed = files.map((file) => ({
    ...file,
    ast: parse(file.source, {
      sourceType: "module",
      plugins: file.path.endsWith(".ts") ? ["typescript"] :
        file.path.endsWith(".tsx") ? ["jsx", "typescript"] : ["jsx"],
    }),
  }));
  const modelFiles = new Set();
  for (const file of parsed) {
    traverse(file.ast, {
      ExportDefaultDeclaration(nodePath) {
        let declaration = nodePath.get("declaration");
        if (declaration.isIdentifier()) {
          const binding = declaration.scope.getBinding(declaration.node.name);
          declaration = binding?.path.isVariableDeclarator() ? binding.path.get("init") : declaration;
        }
        if (!declaration.isCallExpression()) return;
        const callee = declaration.get("callee");
        if (callee.isMemberExpression() && memberName(callee.node) === "model" &&
            callee.get("object").isIdentifier() &&
            importedFrom(callee, callee.node.object.name, "mongoose")) modelFiles.add(file.path);
      },
    });
  }
  const concepts = new Map(Object.entries(descriptions).map(([id, value]) => [
    id,
    { id, category: value[0], name: value[1], definition: value[2], reason: value[3], occurrences: [] },
  ]));
  const needsReview = [];

  for (const file of parsed) {
    function add(id, nodePath, explanation) {
      const node = nodePath.node;
      if (!node.loc) return;
      const scope = functionName(nodePath);
      const enclosingFunction = nodePath.isFunction() ? nodePath : nodePath.getFunctionParent();
      concepts.get(id).occurrences.push({
        id: `${file.path}:${node.start}:${id}`,
        file: file.path,
        start: node.loc.start.line,
        end: node.loc.end.line,
        contextStart: enclosingFunction?.node.loc?.start.line ?? node.loc.start.line,
        contextEnd: enclosingFunction?.node.loc?.end.line ?? node.loc.end.line,
        scope,
        explanation,
      });
    }
    const text = (node) => node ? file.source.slice(node.start, node.end) : "(no argument)";
    traverse(file.ast, {
      VariableDeclaration(nodePath) {
        add(nodePath.node.kind, nodePath, `This ${nodePath.node.kind} declaration introduces ${nodePath.node.declarations.map((item) => text(item.id)).join(", ")}.`);
      },
      FunctionDeclaration(nodePath) {
        add("function", nodePath, `The ${nodePath.node.id?.name || "anonymous"} function groups this behavior.`);
        if (nodePath.node.async) add("async", nodePath, `The async ${nodePath.node.id?.name || "function"} can await asynchronous work.`);
        if (file.path.split("/").includes("controllers") && nodePath.parentPath.isExportNamedDeclaration()) add("controllers", nodePath, `${nodePath.node.id.name} handles a student HTTP request.`);
        if (file.path.split("/").includes("services") && nodePath.parentPath.isExportNamedDeclaration()) add("services", nodePath, `${nodePath.node.id.name} provides an operation used by the application.`);
        if (/^[A-Z]/.test(nodePath.node.id?.name || "") && file.path.endsWith(".jsx")) {
          add("components", nodePath, `${nodePath.node.id.name} defines a React component.`);
          if (nodePath.node.params[0]?.type === "ObjectPattern") add("props", nodePath.get("params.0"), `${nodePath.node.id.name} receives these properties from its parent.`);
        }
      },
      FunctionExpression(nodePath) {
        add("function", nodePath, "This function expression supplies behavior where it is used.");
        if (nodePath.node.async) add("async", nodePath, "This async function can await asynchronous work.");
        if (nodePath.parentPath.isCallExpression() || nodePath.parentPath.isNewExpression()) add("callbacks", nodePath, "This function is passed as an argument to the surrounding call.");
      },
      ObjectMethod(nodePath) {
        if (nodePath.node.async) add("async", nodePath, "This async method can await asynchronous work.");
      },
      ClassMethod(nodePath) {
        if (nodePath.node.async) add("async", nodePath, "This async method can await asynchronous work.");
      },
      ArrowFunctionExpression(nodePath) {
        add("arrow", nodePath, `This arrow function supplies behavior inside ${functionName(nodePath)}.`);
        if (nodePath.node.async) add("async", nodePath, "This async arrow function can await asynchronous work.");
        if (nodePath.parentPath.isCallExpression() || nodePath.parentPath.isNewExpression()) add("callbacks", nodePath, "This function is passed as an argument to the surrounding call.");
      },
      AwaitExpression(nodePath) {
        add("async", nodePath, `Execution waits for ${text(nodePath.node.argument)} before continuing.`);
      },
      TryStatement(nodePath) {
        if (nodePath.node.handler) add("tryCatch", nodePath, "This block handles errors from the operations in its try section.");
      },
      TemplateLiteral(nodePath) {
        if (nodePath.node.expressions.length) add("template", nodePath, "This string combines text with JavaScript expressions.");
      },
      ObjectPattern(nodePath) { add("objectDestructuring", nodePath, `This pattern extracts ${text(nodePath.node)}.`); },
      ArrayPattern(nodePath) { add("arrayDestructuring", nodePath, `This pattern unpacks ${text(nodePath.node)}.`); },
      SpreadElement(nodePath) { add("spread", nodePath, `This expands ${text(nodePath.node.argument)} into its surrounding value.`); },
      RestElement(nodePath) { add("rest", nodePath, `This collects remaining values in ${text(nodePath.node.argument)}.`); },
      ClassDeclaration(nodePath) { add("classes", nodePath, `This declares the ${nodePath.node.id?.name || "anonymous"} class.`); },
      ClassExpression(nodePath) { add("classes", nodePath, "This class expression defines a class."); },
      ObjectExpression(nodePath) { add("objects", nodePath, `This object groups properties used in ${functionName(nodePath)}.`); },
      ImportDeclaration(nodePath) {
        if (file.path.startsWith("server/")) add("modules", nodePath, `This imports code from ${nodePath.node.source.value}.`);
      },
      ExportNamedDeclaration(nodePath) {
        if (file.path.startsWith("server/")) add("modules", nodePath, "This export makes the declaration available to other modules.");
      },
      ExportDefaultDeclaration(nodePath) {
        if (file.path.startsWith("server/")) add("modules", nodePath, "This default export makes a value available to other modules.");
      },
      NewExpression(nodePath) {
        if (nodePath.get("callee").isIdentifier({ name: "Promise" }) && !nodePath.scope.getBinding("Promise")) add("promises", nodePath, "This constructs a promise for an operation that finishes later.");
        const callee = nodePath.get("callee");
        if (callee.isMemberExpression() && memberName(callee.node) === "Schema" && callee.get("object").isIdentifier() && importedFrom(callee, callee.node.object.name, "mongoose")) add("schema", nodePath, "This creates a Mongoose schema with the listed field rules.");
      },
      JSXElement(nodePath) { add("jsx", nodePath, `This JSX element renders part of ${functionName(nodePath)}.`); },
      JSXOpeningElement(nodePath) {
        const name = nodePath.node.name;
        if (name.type === "JSXIdentifier" && /^[A-Z]/.test(name.name) && nodePath.scope.getBinding(name.name)) add("components", nodePath, `${functionName(nodePath)} renders the ${name.name} component.`);
        if (name.type === "JSXIdentifier" && ["input", "select", "textarea"].includes(name.name)) {
          const attributes = nodePath.node.attributes.filter((attribute) => attribute.type === "JSXAttribute");
          if (attributes.some((attribute) => attribute.name.name === "value") &&
              attributes.some((attribute) => attribute.name.name === "onChange")) {
            add("controlled", nodePath, `This ${name.name} receives its value and change handler from ${functionName(nodePath)}.`);
          }
        }
      },
      JSXAttribute(nodePath) {
        if (nodePath.node.name.type === "JSXIdentifier" && /^on[A-Z]/.test(nodePath.node.name.name)) add("event", nodePath, `${nodePath.node.name.name} connects an interaction to the provided handler.`);
      },
      ConditionalExpression(nodePath) {
        if (nodePath.findParent((item) => item.isJSXExpressionContainer())) add("conditional", nodePath, "This condition selects which JSX value is displayed.");
      },
      LogicalExpression(nodePath) {
        if (nodePath.node.operator === "&&" && nodePath.findParent((item) => item.isJSXExpressionContainer())) add("conditional", nodePath, "This condition controls whether the JSX content is displayed.");
      },
      MemberExpression(nodePath) {
        const node = nodePath.node;
        if (memberName(node) && node.object.type === "MemberExpression" && memberName(node.object) === "env" &&
            node.object.object.type === "Identifier" && node.object.object.name === "process" &&
            !nodePath.scope.getBinding("process")) add("environment", nodePath, `The server reads ${text(node)} from its environment.`);
        if (node.object.type === "Identifier" && ["params", "query", "body"].includes(memberName(node))) {
          const fn = nodePath.getFunctionParent();
          if (fn?.node.params.some((param) => param.type === "Identifier" && param.name === node.object.name)) {
            add("request", nodePath, `The handler reads ${text(node)} from its request.`);
            add(memberName(node), nodePath, `The handler reads ${text(node)} from its request.`);
          }
        }
      },
      CallExpression(nodePath) {
        const callee = nodePath.get("callee");
        if (callee.isIdentifier({ name: "fetch" }) && !nodePath.scope.getBinding("fetch")) add("fetch", nodePath, `This request calls ${text(nodePath.node.arguments[0])}.`);
        const hook = reactHook(callee);
        if (hook) add(hook, nodePath, `${functionName(nodePath)} calls ${text(callee.node)} here.`);
        if (callee.isIdentifier() && importedFrom(callee, callee.node.name, "express") && callee.node.name !== "Router") add("express", nodePath, "This call creates the Express application.");
        if (!callee.isMemberExpression()) return;
        const name = memberName(callee.node);
        const receiver = callee.get("object");
        if (["then", "catch", "finally"].includes(name) && isPromise(receiver)) {
          add(name, nodePath, `${text(receiver.node)}.${name}() handles the promise in ${functionName(nodePath)}.`);
        }
        if (arrayMethods.has(name) && isArray(receiver)) {
          add(name, nodePath, `${text(receiver.node)}.${name}() processes the array in ${functionName(nodePath)}.`);
          if (name === "map" && nodePath.findParent((item) => item.isJSXExpressionContainer())) add("lists", nodePath, `This maps ${text(receiver.node)} into elements rendered by React.`);
        } else if (arrayMethods.has(name) && !isModel(receiver, modelFiles, file.path)) {
          needsReview.push({
            id: `${file.path}:${nodePath.node.start}:review`,
            file: file.path,
            start: nodePath.node.loc.start.line,
            end: nodePath.node.loc.end.line,
            contextStart: nodePath.getFunctionParent()?.node.loc?.start.line ?? nodePath.node.loc.start.line,
            contextEnd: nodePath.getFunctionParent()?.node.loc?.end.line ?? nodePath.node.loc.end.line,
            scope: functionName(nodePath),
            explanation: `The receiver of ${text(callee.node)}() could not be verified as an array.`,
          });
        }
        if (isModel(receiver, modelFiles, file.path) && modelMethods.has(name)) {
          add("database", nodePath, `${text(receiver.node)}.${name}() performs the database operation in ${functionName(nodePath)}.`);
          add(`model-${name}`, nodePath, `${text(receiver.node)}.${name}() performs the database operation in ${functionName(nodePath)}.`);
        }
        if (receiver.isIdentifier() && importedFrom(receiver, receiver.node.name, "mongoose") && name === "model") add("model", nodePath, "This creates a Mongoose model from the schema.");
        if (receiver.isIdentifier() && importedFrom(receiver, receiver.node.name, "mongoose") && name === "isObjectIdOrHexString") add("validation", nodePath, `This checks whether ${text(nodePath.node.arguments[0])} is a valid student ID.`);
        if (name === "every" && isArray(receiver) && file.path.split("/").includes("controllers")) add("validation", nodePath, `This checks every value in ${text(receiver.node)}.`);
        if (isExpressReceiver(receiver) && nodePath.node.arguments.length >= 2 && ["get", "post", "put", "patch", "delete"].includes(name)) add("routes", nodePath, `${text(receiver.node)}.${name}() maps an HTTP ${name.toUpperCase()} request to a handler.`);
        if (isExpressReceiver(receiver) && name === "use") {
          add("middleware", nodePath, `${text(receiver.node)}.use() registers middleware or routes.`);
          const argument = nodePath.get("arguments.0");
          if (argument?.isCallExpression() && argument.get("callee").isIdentifier() &&
              importedFrom(argument, argument.node.callee.name, "cors")) {
            add("cors", nodePath, "This registers the CORS middleware on the Express application.");
          }
        }
        if (name === "status" && receiver.isIdentifier() && nodePath.node.arguments[0]?.type === "NumericLiteral") {
          const fn = nodePath.getFunctionParent();
          if (fn?.node.params.some((param) => param.type === "Identifier" && param.name === receiver.node.name)) {
            add("status", nodePath, `${text(receiver.node)}.status() sets HTTP status ${nodePath.node.arguments[0].value}.`);
          }
        }
      },
    });
  }

  return {
    concepts: [...concepts.values()].filter((concept) => concept.occurrences.length),
    needsReview,
    files: Object.fromEntries(files.map((file) => [file.path, file.source])),
  };
}

async function collectDirectory(directory, root, files) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) await collectDirectory(absolute, root, files);
    } else if (entry.isFile() && /\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push({ path: path.relative(root, absolute).split(path.sep).join("/"), source: await readFile(absolute, "utf8") });
    }
  }
}

export async function scanProject(root) {
  const files = [];
  await collectDirectory(path.join(root, "client", "src"), root, files);
  await collectDirectory(path.join(root, "server"), root, files);
  files.sort((a, b) => a.path.localeCompare(b.path));
  return analyzeSources(files);
}
