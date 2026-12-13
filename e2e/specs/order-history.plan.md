# Juice Shop: Order history and track orders (test plan)

Hand-written plan in the format the **planner** agent produces. Use it as input for the **generator**.
Seed: `tests/seed.spec.ts` (logged in as the scan user, on the product list).

## 1. Order history

### 1.1 order history page opens from the account menu
**File:** `tests/generated/order-history-opens.spec.ts`
**Steps:**
1. Open the account menu (top right, "Account").
2. Click "Orders & Payment", then "Order History".
**Expected:**
- URL ends with `#/order-history`.
- A heading "Order History" is visible.

### 1.2 a placed order shows up in order history
**File:** `tests/generated/order-shows-in-history.spec.ts`
**Steps:**
1. Add the first product to the basket and complete checkout (new address, first delivery option, new card 4111111111111111).
2. Open Order History.
**Expected:**
- At least one order row is visible.
- The order shows a "Track order" (truck) button.

## 2. Saved addresses

### 2.1 add a saved address from the account menu
**File:** `tests/generated/saved-address.spec.ts`
**Steps:**
1. Account menu, "Orders & Payment", "My saved addresses".
2. "Add New Address", fill every field, submit.
**Expected:**
- A success toast mentions the address being added.
- The new address name appears in the address table.
