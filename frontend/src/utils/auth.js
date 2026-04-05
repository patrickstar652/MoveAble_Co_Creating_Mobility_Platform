export const PASSENGER_ROLE_ID = 1;
export const DRIVER_ROLE_ID = 2;
export const MANAGER_ROLE_ID = 3;
export const LEADER_ROLE_ID = 4;

const normalizeRoleName = (rawRole, isTeamLeader = false) => {
  if (typeof rawRole === "number") {
    switch (rawRole) {
      case DRIVER_ROLE_ID:
      case LEADER_ROLE_ID:
        return "driver";
      case MANAGER_ROLE_ID:
        return "admin";
      default:
        return "passenger";
    }
  }

  switch (String(rawRole || "").toLowerCase()) {
    case "driver":
      return "driver";
    case "admin":
    case "manager":
      return "admin";
    case "member":
    case "passenger":
      return "passenger";
    default:
      return isTeamLeader ? "driver" : "passenger";
  }
};

export const getRoleIdFromUser = (user) => {
  if (!user) return PASSENGER_ROLE_ID;

  const normalizedRole = normalizeRoleName(
    user.user_role ?? user.role ?? user.role_id,
    user.is_team_leader,
  );

  if (normalizedRole === "driver") {
    return user.is_team_leader ? LEADER_ROLE_ID : DRIVER_ROLE_ID;
  }

  if (normalizedRole === "admin") {
    return MANAGER_ROLE_ID;
  }

  return PASSENGER_ROLE_ID;
};

export const getHomePathFromRoleId = (roleId) => {
  switch (roleId) {
    case DRIVER_ROLE_ID:
      return "/driver/schedule";
    case MANAGER_ROLE_ID:
      return "/manager/dispatch";
    case LEADER_ROLE_ID:
      return "/driver/schedule";
    default:
      return "/booking";
  }
};

export const getHomePathFromUser = (user) =>
  getHomePathFromRoleId(getRoleIdFromUser(user));

export const normalizeAuthUser = (userData) => {
  if (!userData) return null;

  const role = normalizeRoleName(
    userData.user_role ?? userData.role ?? userData.role_id,
    userData.is_team_leader,
  );
  const roleId = getRoleIdFromUser({ ...userData, role });
  const userId = userData.user_id ?? userData.id ?? null;

  return {
    ...userData,
    id: userId,
    user_id: userId,
    role,
    role_id: roleId,
    user_role: userData.user_role ?? role,
    isPassenger: role === "passenger",
    isDriver: role === "driver",
    isAdmin: role === "admin",
    isLeader: roleId === LEADER_ROLE_ID,
  };
};
