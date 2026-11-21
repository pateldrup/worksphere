const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function report(stepName, passed, detail = "") {
  totalTests++;
  if (passed) {
    passedTests++;
    console.log(`  \x1b[32m[PASS]\x1b[0m ${stepName}${detail ? ` (${detail})` : ""}`);
  } else {
    failedTests++;
    console.error(`  \x1b[31m[FAIL]\x1b[0m ${stepName}${detail ? ` - ${detail}` : ""}`);
  }
}

async function runSmokeTests() {
  console.log("==================================================");
  console.log("           FREELANCEHUB SMOKE TEST SUITE          ");
  console.log(`Target Server: ${BASE_URL}`);
  console.log("==================================================\n");

  let testClientId = null;
  let testProjectId = null;
  let testTaskId = null;
  let testDeliverableId = null;

  try {
    // 0. Health / Connection Check
    try {
      const healthRes = await fetch(`${BASE_URL}/api/health`);
      if (healthRes.ok) {
        report("Server Health Check (GET /api/health)", true);
      } else {
        report("Server Health Check (GET /api/health)", false, `HTTP ${healthRes.status}`);
      }
    } catch {
      report(
        "Server Health Check",
        false,
        `Cannot connect to ${BASE_URL}. Ensure Next.js dev server is running (npm run dev).`
      );
      process.exit(1);
    }

    // 1. Create Client
    const clientPayload = {
      name: `Smoke Tester ${Date.now()}`,
      email: `smoke-${Date.now()}@testcompany.io`,
      phone: "+91 99999 88888",
      companyName: "Smoke Testing Corp",
      contactDetails: {
        address: "Test Lab, Tech Hub",
        website: "https://testcompany.io",
      },
      notes: "Temporary client created for smoke validation.",
    };

    const clientRes = await fetch(`${BASE_URL}/api/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clientPayload),
    });
    const clientJson = await clientRes.json();
    const clientCreated = clientRes.status === 201 && clientJson.success && clientJson.data?._id;
    testClientId = clientJson.data?._id;
    report("1. Create Client (POST /api/clients)", clientCreated, `Status: ${clientRes.status}`);

    if (!clientCreated) throw new Error("Client creation failed; aborting subsequent tests.");

    // 2. Create Project
    const projectPayload = {
      client: testClientId,
      title: `Smoke Test Platform ${Date.now()}`,
      description: "Automated smoke validation project.",
      budget: 100000,
      agreedAmount: 100000,
      status: "In Progress",
      priority: "High",
      startDate: new Date().toISOString(),
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const projRes = await fetch(`${BASE_URL}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectPayload),
    });
    const projJson = await projRes.json();
    const projCreated = projRes.status === 201 && projJson.success && projJson.data?._id;
    testProjectId = projJson.data?._id;
    report("2. Create Project (POST /api/projects)", projCreated, `Status: ${projRes.status}`);

    if (!projCreated) throw new Error("Project creation failed; aborting subsequent tests.");

    // 3. Create Task
    const taskPayload = {
      title: "Core Smoke Verification Task",
      description: "Ensure tasks persist and recalculate project progress.",
      type: "Task",
      priority: "Urgent",
      status: "To Do",
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const taskRes = await fetch(`${BASE_URL}/api/projects/${testProjectId}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskPayload),
    });
    const taskJson = await taskRes.json();
    const taskCreated = taskRes.status === 201 && taskJson.success && taskJson.data?.task?._id;
    testTaskId = taskJson.data?.task?._id;
    report("3. Create Task (POST /api/projects/:id/tasks)", taskCreated, `Status: ${taskRes.status}`);

    // 4. Mark Task Completed & Verify Project Progress Updates
    const taskUpdateRes = await fetch(`${BASE_URL}/api/tasks/${testTaskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Completed" }),
    });
    const taskUpdateJson = await taskUpdateRes.json();
    const progressUpdated =
      taskUpdateRes.status === 200 &&
      taskUpdateJson.success &&
      taskUpdateJson.data?.task?.status === "Completed" &&
      taskUpdateJson.data?.projectProgress === 100;
    report(
      "4. Mark Task Completed & Recalculate Progress (PUT /api/tasks/:id)",
      progressUpdated,
      `Project progress: ${taskUpdateJson.data?.projectProgress}%`
    );

    // 5. Create Deliverable with Link and Initial History
    const delivPayload = {
      title: "Smoke Test Architecture Blueprint",
      description: "Deliverable with link and history tracking.",
      status: "Pending",
      links: [
        { label: "Architecture PDF", url: "https://example.com/smoke-architecture.pdf" },
      ],
      note: "Initial blueprint upload",
    };

    const delivRes = await fetch(`${BASE_URL}/api/projects/${testProjectId}/deliverables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(delivPayload),
    });
    const delivJson = await delivRes.json();
    const delivCreated =
      delivRes.status === 201 &&
      delivJson.success &&
      delivJson.data?._id &&
      Array.isArray(delivJson.data?.history) &&
      delivJson.data.history.length === 1;
    testDeliverableId = delivJson.data?._id;
    report(
      "5. Create Deliverable with History & Links (POST /api/projects/:id/deliverables)",
      delivCreated,
      `Initial history count: ${delivJson.data?.history?.length || 0}`
    );

    // 6. Change Deliverable Status & Verify History Grows
    const delivUpdateRes = await fetch(`${BASE_URL}/api/deliverables/${testDeliverableId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "Submitted",
        note: "Updated blueprint for lead signoff",
      }),
    });
    const delivUpdateJson = await delivUpdateRes.json();
    const historyGrown =
      delivUpdateRes.status === 200 &&
      delivUpdateJson.success &&
      delivUpdateJson.data?.status === "Submitted" &&
      delivUpdateJson.data?.history?.length >= 2;
    report(
      "6. Change Deliverable Status & Verify History Grows (PUT /api/deliverables/:id)",
      historyGrown,
      `Updated history count: ${delivUpdateJson.data?.history?.length || 0}`
    );

    // 7. Create Payment Within Limit (Agreed: 100,000; Payment: 40,000)
    const payValidPayload = {
      amount: 40000,
      type: "Advance",
      method: "Bank Transfer (NEFT)",
      note: "Kickoff payment within agreed contract balance",
    };

    const payValidRes = await fetch(`${BASE_URL}/api/projects/${testProjectId}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payValidPayload),
    });
    const payValidJson = await payValidRes.json();
    const payValidSuccess =
      payValidRes.status === 201 &&
      payValidJson.success &&
      payValidJson.data?.payment?.amount === 40000;
    report(
      "7. Record Payment Within Limit (POST /api/projects/:id/payments)",
      payValidSuccess,
      `Recorded ₹40,000 (Status: ${payValidRes.status})`
    );

    // 8. Create Payment Exceeding agreedAmount (Current: 40,000; Attempt: 70,000; Outstanding: 60,000 -> Must return 400)
    const payExcessPayload = {
      amount: 70000,
      type: "Milestone",
      method: "Bank Transfer",
      note: "Attempted excess payment",
    };

    const payExcessRes = await fetch(`${BASE_URL}/api/projects/${testProjectId}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payExcessPayload),
    });
    const payExcessJson = await payExcessRes.json();
    const payExcessBlocked =
      payExcessRes.status === 400 &&
      payExcessJson.success === false &&
      Boolean(payExcessJson.message || payExcessJson.error);
    report(
      "8. Reject Payment Exceeding Outstanding Balance (POST /api/projects/:id/payments)",
      payExcessBlocked,
      `Rejected with HTTP 400: "${payExcessJson.message || payExcessJson.error}"`
    );

    // 9. Verify GET /api/dashboard Returns Success
    const dashRes = await fetch(`${BASE_URL}/api/dashboard`);
    const dashJson = await dashRes.json();
    const dashSuccess =
      dashRes.status === 200 &&
      dashJson.success &&
      typeof dashJson.data?.totalEarnings === "number" &&
      typeof dashJson.data?.totalOutstanding === "number" &&
      Array.isArray(dashJson.data?.projectStatusDistribution);
    report(
      "9. Dashboard Aggregation Pipeline (GET /api/dashboard)",
      dashSuccess,
      `Status: ${dashRes.status}, Total Earnings: ₹${dashJson.data?.totalEarnings}`
    );

    // 10. Verify GET /api/reports Returns Success
    const repRes = await fetch(`${BASE_URL}/api/reports`);
    const repJson = await repRes.json();
    const repSuccess =
      repRes.status === 200 &&
      repJson.success &&
      (Array.isArray(repJson.data?.rows) || Array.isArray(repJson.data?.projects)) &&
      typeof repJson.data?.summary?.totalPaid === "number";
    report(
      "10. Reports Aggregation & Audit Totals (GET /api/reports)",
      repSuccess,
      `Status: ${repRes.status}, Projects in Report: ${repJson.data?.rows?.length || 0}`
    );

    // 11. Delete Client (Cascade Deletion)
    const delClientRes = await fetch(`${BASE_URL}/api/clients/${testClientId}`, {
      method: "DELETE",
    });
    const delClientJson = await delClientRes.json();
    const clientDeleted = delClientRes.status === 200 && delClientJson.success;
    report("11. Cascade Delete Client (DELETE /api/clients/:id)", clientDeleted, `Status: ${delClientRes.status}`);

    // 12. Confirm Related Project & Deliverable Removed (No Orphan Records)
    const checkProjRes = await fetch(`${BASE_URL}/api/projects/${testProjectId}`);
    const checkDelivRes = await fetch(`${BASE_URL}/api/deliverables/${testDeliverableId}`);
    const checkTaskRes = await fetch(`${BASE_URL}/api/tasks/${testTaskId}`);

    const orphanedCleaned =
      checkProjRes.status === 404 &&
      (checkDelivRes.status === 404 || checkDelivRes.status === 400) &&
      (checkTaskRes.status === 404 || checkTaskRes.status === 400);

    report(
      "12. Confirm Cascaded Data Removal (No Orphan Records)",
      orphanedCleaned,
      `Project 404: ${checkProjRes.status === 404}`
    );
  } catch (err) {
    report("Execution Exception", false, err.message);
  }

  console.log("\n==================================================");
  console.log("            SMOKE TEST SUMMARY REPORT            ");
  console.log("==================================================");
  console.log(`Total Tests Run:  ${totalTests}`);
  console.log(`Passed:           \x1b[32m${passedTests}\x1b[0m`);
  console.log(`Failed:           \x1b[31m${failedTests}\x1b[0m`);
  console.log("==================================================");

  if (failedTests > 0) {
    console.error("FAILED: One or more smoke tests failed.");
    process.exit(1);
  } else {
    console.log("SUCCESS: All smoke tests passed cleanly!");
    process.exit(0);
  }
}

runSmokeTests();
