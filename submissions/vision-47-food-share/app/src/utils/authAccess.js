export function hasRoleAccess(userRoles, allowedRoles) {
  return allowedRoles.some((role) => userRoles.includes(role));
}

export function getDashboardPath(userRoles) {
  if (userRoles.includes("admin")) {
    return "/admin/dashboard";
  }

  if (userRoles.includes("donor")) {
    return "/donor/dashboard";
  }

  if (userRoles.includes("receiver")) {
    return "/receiver/dashboard";
  }

  return "/unauthorized";
}
