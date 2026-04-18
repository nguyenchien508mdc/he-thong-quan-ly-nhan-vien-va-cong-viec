import { ObjectUtils } from './object.utils';

// =======================
// 1. INPUT FROM FE
// =======================
const feInput = {
    userId: 1,
    createdAt: "2026-01-01",
    taskId: 99,
    USERNAME: "admin",
    userPhone: "0123456789"
};

console.log("========== FE INPUT ==========");
console.log(feInput);

// =======================
// 2. CONVERT FE → DB
// =======================
const dbData = ObjectUtils.toDb(feInput);

console.log("\n========== DB OUTPUT ==========");
console.log(dbData);

// =======================
// 3. SIMULATE DB RESPONSE
// =======================
const dbResponse = {
    user_id: 1,
    created_at: "2026-01-01",
    task_id: 99,
    username: "admin",
    user_phone: "0123456789"
};

console.log("\n========== DB RESPONSE ==========");
console.log(dbResponse);

// =======================
// 4. CONVERT DB → FE
// =======================
const feData = ObjectUtils.toFe(dbResponse);

console.log("\n========== FE OUTPUT ==========");
console.log(feData);