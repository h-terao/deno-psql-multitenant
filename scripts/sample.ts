const users = {
  "disciplinary-committee": [
    "chinatsu",
    "iori",
    "hina",
    "ako",
  ],
  "problem-solver-68": [
    "aru",
    "mutsuki",
    "kayoko",
    "haruka",
  ],
  "gourmet-research-society": [
    "junko",
    "izumi",
    "akari",
    "haruna",
  ],
};

const tenantIds = Object.keys(users);

console.log("Add tenants...");
for (const tenantId of tenantIds) {
  console.log(`=> Add tenant with id ${tenantId}`);
  const resp = await fetch(
    new Request(`http://localhost:8000/tenants`, {
      method: "POST",
      body: JSON.stringify({ tenantId }),
      headers: {
        "Content-Type": "application/json",
      },
    }),
  );
  console.log(`Status: ${resp.status}, OK: ${resp.ok}`);
  if (!resp.ok) {
    console.error(`Failed to add tenant ${tenantId}: ${await resp.text()}`);
  }
}

console.log("Add users...");
for (const [tenantId, names] of Object.entries(users)) {
  for (const name of names) {
    console.log(`=> Add user ${name} to tenant ${tenantId}`);
    const resp = await fetch(
      new Request(`http://localhost:8000/users`, {
        method: "POST",
        body: JSON.stringify({ name }),
        headers: {
          "Content-Type": "application/json",
          "X-Tenant-Id": tenantId,
        },
      }),
    );
    if (!resp.ok) {
      console.error(`Failed to add user ${name} to tenant ${tenantId}`);
    }
  }
}

console.log("Finished! Check users...");
for (const [tenantId, names] of Object.entries(users)) {
  const resp = await fetch(
    new Request(`http://localhost:8000/users`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Tenant-Id": tenantId,
      },
    }),
  );
  if (!resp.ok) {
    console.error(`Failed to fetch users for tenant ${tenantId}`);
  }
  const resp_json = await resp.json();
  console.log(
    `${tenantId} | Expected: ${names} | Actual: ${
      resp_json.map(JSON.stringify)
    }`,
  );
}
