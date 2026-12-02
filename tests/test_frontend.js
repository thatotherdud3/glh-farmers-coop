// check the startup state without needing a browser
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("frontend/app.js", "utf8");

function run(saved) {
  const context = vm.createContext({
    localStorage: { getItem: () => saved, setItem() {}, removeItem() {} },
    document: { getElementById: () => null, querySelector: () => null, addEventListener() {} },
    console
  });
  vm.runInContext(source, context);
  return {
    count: vm.runInContext("cart.length", context),
    cart: vm.runInContext("JSON.stringify(cart)", context),
    remaining: (item) => vm.runInContext("remainingProduceStock(" + JSON.stringify(item) + ")", context),
    wrap: (index, delta, count) => vm.runInContext("wrapProduceIndex(" + [index,delta,count].join(",") + ")", context),
    declaration: value => vm.runInContext(
      "buildAllergenDeclaration(" + JSON.stringify(value) + ")", context
    )
  };
}

assert.equal(run("{invalid").count, 0);
assert.equal(run('{"items":[]}').count, 0);
assert.equal(run("null").count, 0);
assert.equal(run('[null,{"product_id":1,"quantity":2},{"product_id":2,"quantity":0}]').count, 1);
assert.equal(run('[{"product_id":1,"quantity":2}]').count, 1);
assert.equal(run("[]").declaration("Eggs"), "Contains: Eggs");
assert.equal(run("[]").declaration("No Allergens Present"),
  "Contains: None of the listed allergens");
console.log("frontend startup and allergen checks passed");

assert.equal(run('[{"product_id":1,"quantity":2}]').remaining({product_id:1,stock_level:5}), 3);
assert.equal(run('[{"product_id":1,"quantity":5}]').remaining({product_id:1,stock_level:2}), 0);
assert.equal(run("[]").remaining({product_id:1,stock_level:0}), 0);
assert.equal(run("[]").wrap(0,-1,6), 5);
assert.equal(run("[]").wrap(5,1,6), 0);
