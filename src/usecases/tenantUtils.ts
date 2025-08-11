export const getTenantName = (tenantId: string): string => {
  return `tenant_${tenantId}`;
};

export const getTenantId = (tenantName: string): string => {
  const match = tenantName.match(/^tenant_(.+)$/);
  return match ? match[1] : tenantName;
};

export const TENANT_NAME_LIKE = "tenant_%";
