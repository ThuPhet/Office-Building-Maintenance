import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { REGISTRATION_REQUEST_STATUS } from '../src/common/constants/registration.constants';
import { BCRYPT_COST } from '../src/common/constants/security.constant';
import { NOTIFICATION_TYPES } from '../src/modules/notifications/notifications.constants';

const prisma = new PrismaClient();

const roles = [
  {
    code: 'EMPLOYEE',
    name: 'Employee',
    description: 'Office employee who submits and tracks maintenance requests.'
  },
  {
    code: 'TECHNICIAN',
    name: 'Technician',
    description: 'Technical assignee who works on active maintenance requests.'
  },
  {
    code: 'MANAGER',
    name: 'Manager',
    description: 'Manager who triages, assigns, and closes requests.'
  }
] as const;

const statuses = [
  {
    code: 'Submitted',
    name: 'Submitted',
    displayOrder: 1,
    isTerminal: false,
    description: 'Request submitted and waiting for manager review.'
  },
  {
    code: 'InReview',
    name: 'In Review',
    displayOrder: 2,
    isTerminal: false,
    description: 'Request is being reviewed and triaged by a manager.'
  },
  {
    code: 'Assigned',
    name: 'Assigned',
    displayOrder: 3,
    isTerminal: false,
    description: 'Request has an active technician assignment.'
  },
  {
    code: 'InProgress',
    name: 'In Progress',
    displayOrder: 4,
    isTerminal: false,
    description: 'Technician is actively working on the request.'
  },
  {
    code: 'OnHold',
    name: 'On Hold',
    displayOrder: 5,
    isTerminal: false,
    description: 'Request is blocked or waiting for an external dependency.'
  },
  {
    code: 'Resolved',
    name: 'Resolved',
    displayOrder: 6,
    isTerminal: false,
    description: 'Technician marked the request as resolved pending manager verification.'
  },
  {
    code: 'Closed',
    name: 'Closed',
    displayOrder: 7,
    isTerminal: true,
    description: 'Manager verified and closed the request.'
  },
  {
    code: 'Rejected',
    name: 'Rejected',
    displayOrder: 8,
    isTerminal: true,
    description: 'Manager rejected the request during triage.'
  }
] as const;

const priorities = [
  {
    code: 'CRIT',
    name: 'Critical',
    weight: 1,
    defaultSlaHours: 4,
    description: 'Critical incident requiring immediate attention.'
  },
  {
    code: 'HIGH',
    name: 'High',
    weight: 2,
    defaultSlaHours: 8,
    description: 'High priority issue with significant impact.'
  },
  {
    code: 'MED',
    name: 'Medium',
    weight: 3,
    defaultSlaHours: 24,
    description: 'Standard maintenance issue with normal urgency.'
  },
  {
    code: 'LOW',
    name: 'Low',
    weight: 4,
    defaultSlaHours: 72,
    description: 'Low-priority issue that can be scheduled later.'
  },
  {
    code: 'PLAN',
    name: 'Planned',
    weight: 5,
    defaultSlaHours: 168,
    description: 'Planned maintenance work with a longer default SLA.'
  }
] as const;

const categories = [
  {
    code: 'IT',
    name: 'IT Support',
    description: 'Hardware, software, and endpoint support issues.'
  },
  {
    code: 'HVAC',
    name: 'HVAC',
    description: 'Heating, ventilation, and air conditioning maintenance.'
  },
  {
    code: 'ELEC',
    name: 'Electrical',
    description: 'Lighting, power, and electrical safety issues.'
  },
  {
    code: 'PLMB',
    name: 'Plumbing',
    description: 'Water supply, drainage, and plumbing-related issues.'
  },
  {
    code: 'CLN',
    name: 'Cleaning',
    description: 'Cleaning and sanitation requests.'
  },
  {
    code: 'SECU',
    name: 'Security',
    description: 'Access control, CCTV, and physical security issues.'
  },
  {
    code: 'FURN',
    name: 'Furniture',
    description: 'Furniture repair and office moving requests.'
  },
  {
    code: 'NET',
    name: 'Network',
    description: 'LAN, WAN, and Wi-Fi connectivity issues.'
  },
  {
    code: 'FIRE',
    name: 'Fire Safety',
    description: 'Fire alarm, extinguisher, and fire-safety issues.'
  },
  {
    code: 'GEN',
    name: 'General',
    description: 'General maintenance requests that do not fit another category.'
  }
] as const;

const locations = [
  {
    floorNo: 1,
    roomCode: 'HQ-101',
    roomName: 'Main Lobby',
    description: 'Ground floor reception and visitor waiting area.'
  },
  {
    floorNo: 2,
    roomCode: 'HQ-215',
    roomName: 'Open Workspace',
    description: 'Primary employee working area for office staff.'
  },
  {
    floorNo: 3,
    roomCode: 'HQ-302',
    roomName: 'Conference Alpha',
    description: 'Large meeting room used for cross-team meetings.'
  },
  {
    floorNo: 4,
    roomCode: 'HQ-410',
    roomName: 'Pantry',
    description: 'Shared pantry and break area.'
  },
  {
    floorNo: 5,
    roomCode: 'HQ-503',
    roomName: 'Server Room',
    description: 'Restricted server room and core infrastructure area.'
  },
  {
    floorNo: 6,
    roomCode: 'HQ-612',
    roomName: 'Manager Office',
    description: 'Manager office and operations coordination space.'
  }
] as const;

const demoPassword = 'FacilityOS2026!';
const pendingRequestPassword = 'PendingPass2026!';

const demoUsers = [
  {
    username: 'employee.demo',
    email: 'employee@facilityos.local',
    fullName: 'Employee Demo',
    roleCode: 'EMPLOYEE',
    accountStatus: 'Active'
  },
  {
    username: 'employee.secondary',
    email: 'employee.secondary@facilityos.local',
    fullName: 'Employee Secondary',
    roleCode: 'EMPLOYEE',
    accountStatus: 'Active'
  },
  {
    username: 'technician.demo',
    email: 'technician@facilityos.local',
    fullName: 'Technician Demo',
    roleCode: 'TECHNICIAN',
    accountStatus: 'Active'
  },
  {
    username: 'technician.beta',
    email: 'technician.beta@facilityos.local',
    fullName: 'Technician Beta',
    roleCode: 'TECHNICIAN',
    accountStatus: 'Active'
  },
  {
    username: 'manager.demo',
    email: 'manager@facilityos.local',
    fullName: 'Manager Demo',
    roleCode: 'MANAGER',
    accountStatus: 'Active'
  },
  {
    username: 'locked.demo',
    email: 'locked@facilityos.local',
    fullName: 'Locked Demo',
    roleCode: 'EMPLOYEE',
    accountStatus: 'Locked'
  }
] as const;

const demoRegistrationRequests = [
  {
    fullName: 'Pending Employee',
    username: 'pending.employee',
    email: 'pending.employee@facilityos.local',
    phone: '0900000001',
    department: 'Finance',
    requestedRoleCode: 'EMPLOYEE',
    status: REGISTRATION_REQUEST_STATUS.PendingApproval,
    rejectionReason: null
  },
  {
    fullName: 'Rejected Technician',
    username: 'rejected.tech',
    email: 'rejected.tech@facilityos.local',
    phone: '0900000002',
    department: 'Facility',
    requestedRoleCode: 'TECHNICIAN',
    status: REGISTRATION_REQUEST_STATUS.Rejected,
    rejectionReason: 'Demo rejection - not part of the facility team.'
  }
] as const;

async function main() {
  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        description: role.description
      },
      create: {
        code: role.code,
        name: role.name,
        description: role.description
      }
    });
  }

  for (const status of statuses) {
    await prisma.requestStatus.upsert({
      where: { code: status.code },
      update: {
        name: status.name,
        displayOrder: status.displayOrder,
        isTerminal: status.isTerminal,
        description: status.description,
        isActive: true
      },
      create: {
        code: status.code,
        name: status.name,
        displayOrder: status.displayOrder,
        isTerminal: status.isTerminal,
        description: status.description,
        isActive: true
      }
    });
  }

  for (const priority of priorities) {
    await prisma.priorityLevel.upsert({
      where: { code: priority.code },
      update: {
        name: priority.name,
        weight: priority.weight,
        defaultSlaHours: priority.defaultSlaHours,
        description: priority.description,
        isActive: true
      },
      create: {
        code: priority.code,
        name: priority.name,
        weight: priority.weight,
        defaultSlaHours: priority.defaultSlaHours,
        description: priority.description,
        isActive: true
      }
    });
  }

  for (const category of categories) {
    await prisma.requestCategory.upsert({
      where: { code: category.code },
      update: {
        name: category.name,
        description: category.description,
        isActive: true
      },
      create: {
        code: category.code,
        name: category.name,
        description: category.description,
        isActive: true
      }
    });
  }

  for (const location of locations) {
    await prisma.location.upsert({
      where: {
        floorNo_roomCode: {
          floorNo: location.floorNo,
          roomCode: location.roomCode
        }
      },
      update: {
        roomName: location.roomName,
        description: location.description,
        isActive: true
      },
      create: {
        floorNo: location.floorNo,
        roomCode: location.roomCode,
        roomName: location.roomName,
        description: location.description,
        isActive: true
      }
    });
  }

  const roleRecords = await prisma.role.findMany({
    where: {
      code: {
        in: roles.map((role) => role.code)
      }
    }
  });
  const roleIdByCode = new Map(
    roleRecords.map((role) => [role.code, role.id])
  );

  // Demo-only password for local testing. Do not reuse this credential in production.
  for (const user of demoUsers) {
    const roleId = roleIdByCode.get(user.roleCode);

    if (!roleId) {
      throw new Error(`Missing role for demo user: ${user.roleCode}`);
    }

    const passwordHash = await bcrypt.hash(demoPassword, BCRYPT_COST);

    await prisma.user.upsert({
      where: { username: user.username },
      update: {
        roleId,
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        accountStatus: user.accountStatus
      },
      create: {
        roleId,
        username: user.username,
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        accountStatus: user.accountStatus
      }
    });
  }

  const manager = await prisma.user.findUnique({
    where: { username: 'manager.demo' }
  });

  if (!manager) {
    throw new Error('Missing manager.demo user for registration request seed.');
  }

  const registrationPasswordHash = await bcrypt.hash(
    pendingRequestPassword,
    BCRYPT_COST
  );

  for (const registrationRequest of demoRegistrationRequests) {
    const existingCount = await prisma.registrationRequest.count({
      where: {
        username: registrationRequest.username,
        status: {
          not: REGISTRATION_REQUEST_STATUS.Approved
        }
      }
    });

    if (existingCount > 0) {
      continue;
    }

    await prisma.registrationRequest.create({
      data: {
        fullName: registrationRequest.fullName,
        username: registrationRequest.username,
        email: registrationRequest.email,
        phone: registrationRequest.phone,
        department: registrationRequest.department,
        requestedRoleCode: registrationRequest.requestedRoleCode,
        passwordHash: registrationPasswordHash,
        status: registrationRequest.status,
        rejectionReason: registrationRequest.rejectionReason,
        reviewedByUserId:
          registrationRequest.status === REGISTRATION_REQUEST_STATUS.Rejected
            ? manager.id
            : null,
        reviewedAt:
          registrationRequest.status === REGISTRATION_REQUEST_STATUS.Rejected
            ? new Date()
            : null
      }
    });
  }

  await seedEmployeeRequests();
  await seedComments();
  await seedNotifications();

  console.info('Canonical master data seed completed.');
}

async function seedComments() {
  const [employee, manager, technician] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'employee.demo' } }),
    prisma.user.findUnique({ where: { username: 'manager.demo' } }),
    prisma.user.findUnique({ where: { username: 'technician.demo' } })
  ]);
  const requests = await prisma.maintenanceRequest.findMany({
    where: {
      ticketNo: {
        in: [
          currentTicketNo(2),
          currentTicketNo(6),
          currentTicketNo(8),
          currentTicketNo(10)
        ]
      }
    },
    select: {
      id: true,
      ticketNo: true
    }
  });

  if (!employee || !manager || !technician || requests.length < 4) {
    throw new Error('Missing demo data needed to seed comments.');
  }

  const existingCount = await prisma.requestComment.count({
    where: {
      requestId: {
        in: requests.map((request) => request.id)
      }
    }
  });

  if (existingCount > 0) {
    return;
  }

  const requestByTicketNo = new Map(
    requests.map((request) => [request.ticketNo, request])
  );

  const inReviewThread = await prisma.requestComment.create({
    data: {
      requestId: requestByTicketNo.get(currentTicketNo(2))!.id,
      authorUserId: manager.id,
      content: 'I have started triage and will confirm priority after checking room availability.'
    }
  });
  await prisma.requestComment.create({
    data: {
      requestId: inReviewThread.requestId,
      authorUserId: employee.id,
      parentCommentId: inReviewThread.id,
      content: 'The room is available after 3 PM if the projector needs a live test.'
    }
  });

  const assignedThread = await prisma.requestComment.create({
    data: {
      requestId: requestByTicketNo.get(currentTicketNo(6))!.id,
      authorUserId: manager.id,
      content: 'Please inspect the cooling unit before the end of the day.'
    }
  });
  await prisma.requestComment.create({
    data: {
      requestId: assignedThread.requestId,
      authorUserId: technician.id,
      parentCommentId: assignedThread.id,
      content: 'Acknowledged. I will start with the temperature sensor and fan relay.'
    }
  });

  await prisma.requestComment.create({
    data: {
      requestId: requestByTicketNo.get(currentTicketNo(8))!.id,
      authorUserId: technician.id,
      content: 'Diagnostics started. I found vibration around the fan belt assembly.'
    }
  });

  await prisma.requestComment.create({
    data: {
      requestId: requestByTicketNo.get(currentTicketNo(10))!.id,
      authorUserId: employee.id,
      content: 'Thanks for the update. Please confirm when the room is safe to use again.'
    }
  });
}

async function seedNotifications() {
  const [employee, manager, technician] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'employee.demo' } }),
    prisma.user.findUnique({ where: { username: 'manager.demo' } }),
    prisma.user.findUnique({ where: { username: 'technician.demo' } })
  ]);
  const requests = await prisma.maintenanceRequest.findMany({
    where: {
      ticketNo: {
        in: Array.from({ length: 11 }, (_, index) => currentTicketNo(index + 1))
      }
    },
    select: {
      id: true,
      ticketNo: true,
      title: true
    }
  });

  if (!employee || !manager || !technician || requests.length < 11) {
    throw new Error('Missing demo data needed to seed notifications.');
  }

  const existingCount = await prisma.notification.count({
    where: {
      recipientUserId: {
        in: [employee.id, manager.id, technician.id]
      }
    }
  });

  if (existingCount > 0) {
    return;
  }

  const requestByTicketNo = new Map(
    requests.map((request) => [request.ticketNo, request])
  );
  const notificationSeed = [
    {
      recipientUserId: manager.id,
      requestNumber: 1,
      notificationType: NOTIFICATION_TYPES.REQUEST_SUBMITTED,
      title: 'New request submitted',
      message: 'Laptop charger broken is waiting in the manager queue.',
      isRead: false
    },
    {
      recipientUserId: employee.id,
      requestNumber: 2,
      notificationType: NOTIFICATION_TYPES.REQUEST_TRIAGED,
      title: 'Request moved to In Review',
      message: 'Conference room projector flickers has been triaged.',
      isRead: false
    },
    {
      recipientUserId: technician.id,
      requestNumber: 6,
      notificationType: NOTIFICATION_TYPES.TASK_ASSIGNED,
      title: 'New task assigned',
      message: 'Server room cooling inspection is assigned to you.',
      isRead: false
    },
    {
      recipientUserId: employee.id,
      requestNumber: 6,
      notificationType: NOTIFICATION_TYPES.REQUEST_ASSIGNED,
      title: 'Technician assigned',
      message: 'A technician has been assigned to Server room cooling inspection.',
      isRead: true
    },
    {
      recipientUserId: technician.id,
      requestNumber: 8,
      notificationType: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: 'New comment on active task',
      message: 'A new comment was added to Air handler fan diagnostic.',
      isRead: false
    },
    {
      recipientUserId: employee.id,
      requestNumber: 8,
      notificationType: NOTIFICATION_TYPES.WORK_STATUS_CHANGED,
      title: 'Technician started work',
      message: 'Air handler fan diagnostic is now in progress.',
      isRead: true
    },
    {
      recipientUserId: manager.id,
      requestNumber: 8,
      notificationType: NOTIFICATION_TYPES.WORK_STATUS_CHANGED,
      title: 'Work status changed',
      message: 'Air handler fan diagnostic moved to In Progress.',
      isRead: false
    },
    {
      recipientUserId: technician.id,
      requestNumber: 9,
      notificationType: NOTIFICATION_TYPES.WORK_STATUS_CHANGED,
      title: 'Task is on hold',
      message: 'Replacement valve waiting parts is blocked by parts availability.',
      isRead: true
    },
    {
      recipientUserId: employee.id,
      requestNumber: 10,
      notificationType: NOTIFICATION_TYPES.REQUEST_RESOLVED,
      title: 'Request resolved',
      message: 'Air handler balancing verification was marked resolved.',
      isRead: false
    },
    {
      recipientUserId: manager.id,
      requestNumber: 10,
      notificationType: NOTIFICATION_TYPES.REQUEST_RESOLVED,
      title: 'Resolution ready for review',
      message: 'Air handler balancing verification needs manager verification.',
      isRead: false
    },
    {
      recipientUserId: employee.id,
      requestNumber: 11,
      notificationType: NOTIFICATION_TYPES.REQUEST_CLOSED,
      title: 'Request closed',
      message: 'Lobby access reader close-out was verified and closed.',
      isRead: true
    },
    {
      recipientUserId: technician.id,
      requestNumber: 11,
      notificationType: NOTIFICATION_TYPES.REQUEST_CLOSED,
      title: 'Task closed',
      message: 'Lobby access reader close-out has been closed by the manager.',
      isRead: true
    },
    {
      recipientUserId: manager.id,
      requestNumber: 7,
      notificationType: NOTIFICATION_TYPES.TASK_UNASSIGNED,
      title: 'Technician changed',
      message: 'Office lights flickering was reassigned after workload review.',
      isRead: true
    },
    {
      recipientUserId: technician.id,
      requestNumber: 7,
      notificationType: NOTIFICATION_TYPES.TASK_UNASSIGNED,
      title: 'Task reassigned',
      message: 'Office lights flickering is no longer assigned to you.',
      isRead: true
    },
    {
      recipientUserId: employee.id,
      requestNumber: 5,
      notificationType: NOTIFICATION_TYPES.REQUEST_REJECTED,
      title: 'Request rejected',
      message: 'Duplicate chair repair request was rejected as a duplicate.',
      isRead: false
    },
    {
      recipientUserId: manager.id,
      requestNumber: 2,
      notificationType: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: 'New comment on triage request',
      message: 'Employee Demo added context for projector testing.',
      isRead: true
    },
    {
      recipientUserId: technician.id,
      requestNumber: 10,
      notificationType: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: 'New comment on resolved task',
      message: 'Employee Demo asked for final room safety confirmation.',
      isRead: false
    },
    {
      recipientUserId: manager.id,
      requestNumber: 3,
      notificationType: NOTIFICATION_TYPES.REQUEST_SUBMITTED,
      title: 'New request submitted',
      message: 'Pantry sink drains slowly is waiting for triage.',
      isRead: false
    },
    {
      recipientUserId: employee.id,
      requestNumber: 4,
      notificationType: NOTIFICATION_TYPES.REQUEST_TRIAGED,
      title: 'Request triaged',
      message: 'Lobby access reader intermittent was reviewed by the manager.',
      isRead: true
    },
    {
      recipientUserId: technician.id,
      requestNumber: 6,
      notificationType: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: 'Manager comment added',
      message: 'Manager Demo added inspection instructions.',
      isRead: false
    }
  ] as const;

  for (const item of notificationSeed) {
    const request = requestByTicketNo.get(currentTicketNo(item.requestNumber));

    await prisma.notification.create({
      data: {
        recipientUserId: item.recipientUserId,
        requestId: request?.id,
        notificationType: item.notificationType,
        title: item.title,
        message: item.message,
        isRead: item.isRead,
        readAt: item.isRead ? new Date() : null
      }
    });
  }
}

function currentTicketNo(sequence: number) {
  const year = new Date().getUTCFullYear();

  return `REQ-${year}-${sequence.toString().padStart(6, '0')}`;
}

async function seedEmployeeRequests() {
  const year = new Date().getUTCFullYear();
  const employee = await prisma.user.findUnique({
    where: { username: 'employee.demo' }
  });
  const manager = await prisma.user.findUnique({
    where: { username: 'manager.demo' }
  });
  const submitted = await prisma.requestStatus.findUnique({
    where: { code: 'Submitted' }
  });
  const inReview = await prisma.requestStatus.findUnique({
    where: { code: 'InReview' }
  });
  const rejected = await prisma.requestStatus.findUnique({
    where: { code: 'Rejected' }
  });
  const assigned = await prisma.requestStatus.findUnique({
    where: { code: 'Assigned' }
  });
  const inProgress = await prisma.requestStatus.findUnique({
    where: { code: 'InProgress' }
  });
  const onHold = await prisma.requestStatus.findUnique({
    where: { code: 'OnHold' }
  });
  const resolved = await prisma.requestStatus.findUnique({
    where: { code: 'Resolved' }
  });
  const closed = await prisma.requestStatus.findUnique({
    where: { code: 'Closed' }
  });
  const technicianDemo = await prisma.user.findUnique({
    where: { username: 'technician.demo' }
  });
  const technicianBeta = await prisma.user.findUnique({
    where: { username: 'technician.beta' }
  });
  const locations = await prisma.location.findMany({
    orderBy: [{ floorNo: 'asc' }, { roomCode: 'asc' }]
  });
  const categories = await prisma.requestCategory.findMany();
  const priorities = await prisma.priorityLevel.findMany();

  if (
    !employee ||
    !manager ||
    !submitted ||
    !inReview ||
    !rejected ||
    !assigned ||
    !inProgress ||
    !onHold ||
    !resolved ||
    !closed ||
    !technicianDemo ||
    !technicianBeta ||
    locations.length < 3
  ) {
    throw new Error('Missing demo data needed to seed employee requests.');
  }

  const statusByCode = new Map(
    [
      submitted,
      inReview,
      rejected,
      assigned,
      inProgress,
      onHold,
      resolved,
      closed
    ].map((item) => [item.code, item])
  );
  const categoryByCode = new Map(categories.map((item) => [item.code, item]));
  const priorityByCode = new Map(priorities.map((item) => [item.code, item]));
  const locationByRoom = new Map(
    locations.map((item) => [item.roomCode, item])
  );

  const demoRequests = [
    {
      ticketNo: `REQ-${year}-000001`,
      title: 'Laptop charger broken',
      description:
        'The shared laptop charger at the open workspace is no longer charging devices consistently.',
      locationRoom: 'HQ-215',
      categoryCode: 'IT',
      priorityCode: 'MED',
      statusCode: 'Submitted'
    },
    {
      ticketNo: `REQ-${year}-000002`,
      title: 'Conference room projector flickers',
      description:
        'Conference Alpha projector flickers every few minutes during presentations.',
      locationRoom: 'HQ-302',
      categoryCode: 'IT',
      priorityCode: 'HIGH',
      statusCode: 'InReview'
    },
    {
      ticketNo: `REQ-${year}-000003`,
      title: 'Pantry sink drains slowly',
      description:
        'The pantry sink on floor 4 drains very slowly and needs inspection before it blocks completely.',
      locationRoom: 'HQ-410',
      categoryCode: 'PLMB',
      priorityCode: 'LOW',
      statusCode: 'Submitted'
    },
    {
      ticketNo: `REQ-${year}-000004`,
      title: 'Lobby access reader intermittent',
      description:
        'The lobby card reader occasionally rejects valid employee badges on first scan.',
      locationRoom: 'HQ-101',
      categoryCode: 'SECU',
      priorityCode: 'MED',
      statusCode: 'InReview'
    },
    {
      ticketNo: `REQ-${year}-000005`,
      title: 'Duplicate chair repair request',
      description:
        'This chair repair request duplicates an existing facility ticket for the same workstation.',
      locationRoom: 'HQ-215',
      categoryCode: 'FURN',
      priorityCode: 'LOW',
      statusCode: 'Rejected'
    },
    {
      ticketNo: `REQ-${year}-000006`,
      title: 'Server room cooling inspection',
      description:
        'Server room temperature is rising and needs technician inspection.',
      locationRoom: 'HQ-503',
      categoryCode: 'HVAC',
      priorityCode: 'HIGH',
      statusCode: 'Assigned',
      activeTechnicianUsername: 'technician.demo',
      assignmentNote: 'Please inspect cooling before end of day.'
    },
    {
      ticketNo: `REQ-${year}-000007`,
      title: 'Office lights flickering',
      description:
        'Lights near the manager office flicker intermittently during working hours.',
      locationRoom: 'HQ-612',
      categoryCode: 'ELEC',
      priorityCode: 'MED',
      statusCode: 'Assigned',
      activeTechnicianUsername: 'technician.beta',
      assignmentNote: 'Reassigned after technician workload review.',
      previousTechnicianUsername: 'technician.demo',
      reassignmentReason: 'Technician Demo overloaded with critical issue REQ-2026-000006'
    },
    {
      ticketNo: `REQ-${year}-000008`,
      title: 'Air handler fan diagnostic',
      description:
        'Air handler fan is vibrating heavily and needs technician execution evidence.',
      locationRoom: 'HQ-503',
      categoryCode: 'HVAC',
      priorityCode: 'HIGH',
      statusCode: 'InProgress',
      activeTechnicianUsername: 'technician.demo',
      assignmentNote: 'Start with fan belt and relay diagnostics.',
      dueOffsetHours: -12,
      workLogs: [
        {
          note: 'Started fan vibration diagnostics and isolated the unit.',
          minutes: 30
        },
        {
          note: 'Found loose belt tension and documented before repair evidence.',
          minutes: 45
        }
      ]
    },
    {
      ticketNo: `REQ-${year}-000009`,
      title: 'Replacement valve waiting parts',
      description:
        'Pantry shutoff valve replacement is paused while waiting for matching parts.',
      locationRoom: 'HQ-410',
      categoryCode: 'PLMB',
      priorityCode: 'MED',
      statusCode: 'OnHold',
      activeTechnicianUsername: 'technician.demo',
      assignmentNote: 'Inspect leak source and pause if replacement parts are needed.',
      workLogs: [
        {
          note: 'Started leak inspection and confirmed valve replacement is required.',
          minutes: 35
        },
        {
          note: 'Waiting parts ETA 2h before replacement can continue.',
          minutes: 0
        }
      ]
    },
    {
      ticketNo: `REQ-${year}-000010`,
      title: 'Air handler balancing verification',
      description:
        'Air handler fan was repaired and needs manager verification before close-out.',
      locationRoom: 'HQ-503',
      categoryCode: 'HVAC',
      priorityCode: 'HIGH',
      statusCode: 'Resolved',
      activeTechnicianUsername: 'technician.demo',
      assignmentNote: 'Repair fan relay and verify airflow after replacement.',
      dueOffsetHours: 24,
      workLogs: [
        {
          note: 'Started fan relay replacement and airflow diagnostics.',
          minutes: 45
        },
        {
          note: 'Replaced relay and verified stable airflow across the server room.',
          minutes: 60
        }
      ],
      completionNote: 'Technician marked the air handler repair as resolved.'
    },
    {
      ticketNo: `REQ-${year}-000011`,
      title: 'Lobby access reader close-out',
      description:
        'Lobby access reader repair was verified and closed by the manager.',
      locationRoom: 'HQ-101',
      categoryCode: 'SECU',
      priorityCode: 'MED',
      statusCode: 'Closed',
      activeTechnicianUsername: 'technician.demo',
      assignmentNote: 'Replace card reader module and verify badge scans.',
      dueOffsetHours: -24,
      workLogs: [
        {
          note: 'Started access reader diagnostics and isolated faulty module.',
          minutes: 35
        },
        {
          note: 'Replaced reader module and verified employee badge scans.',
          minutes: 50
        }
      ],
      completionNote: 'Technician marked the access reader repair as resolved.',
      closingNote: 'Verified badge access works as expected.'
    }
  ] as const;

  for (const demoRequest of demoRequests) {
    const status = statusByCode.get(demoRequest.statusCode);
    const location = locationByRoom.get(demoRequest.locationRoom);
    const category = categoryByCode.get(demoRequest.categoryCode);
    const priority = priorityByCode.get(demoRequest.priorityCode);
    const isTriaged = [
      'InReview',
      'Assigned',
      'InProgress',
      'OnHold',
      'Resolved',
      'Closed'
    ].includes(demoRequest.statusCode);
    const dueAt =
      isTriaged && 'dueOffsetHours' in demoRequest
        ? new Date(Date.now() + demoRequest.dueOffsetHours * 60 * 60 * 1000)
        : isTriaged
          ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          : null;
    const createdAt =
      dueAt && dueAt.getTime() <= Date.now()
        ? new Date(dueAt.getTime() - 7 * 24 * 60 * 60 * 1000)
        : new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    if (!status || !location || !category || !priority) {
      throw new Error(`Missing master data for ${demoRequest.ticketNo}`);
    }

    const request = await prisma.maintenanceRequest.upsert({
      where: { ticketNo: demoRequest.ticketNo },
      update: {
        requesterId: employee.id,
        locationId: location.id,
        reportedCategoryId: category.id,
        reportedPriorityId: priority.id,
        categoryId: isTriaged ? category.id : null,
        priorityId: isTriaged ? priority.id : null,
        dueAt,
        currentStatusId: status.id,
        title: demoRequest.title,
        description: demoRequest.description,
        createdAt
      },
      create: {
        requesterId: employee.id,
        locationId: location.id,
        reportedCategoryId: category.id,
        reportedPriorityId: priority.id,
        categoryId: isTriaged ? category.id : null,
        priorityId: isTriaged ? priority.id : null,
        dueAt,
        currentStatusId: status.id,
        ticketNo: demoRequest.ticketNo,
        title: demoRequest.title,
        description: demoRequest.description,
        createdAt
      }
    });

    const historyCount = await prisma.statusHistory.count({
      where: { requestId: request.id }
    });

    if (historyCount === 0) {
      await prisma.statusHistory.create({
        data: {
          requestId: request.id,
          fromStatusId: null,
          toStatusId: submitted.id,
          changedByUserId: employee.id,
          note: 'Request submitted'
        }
      });

      if (demoRequest.statusCode === 'InReview') {
        await prisma.statusHistory.create({
          data: {
            requestId: request.id,
            fromStatusId: submitted.id,
            toStatusId: inReview.id,
            changedByUserId: manager.id,
            note: 'Manager started triage'
          }
        });
      } else if (
        ['Assigned', 'InProgress', 'OnHold', 'Resolved', 'Closed'].includes(
          demoRequest.statusCode
        )
      ) {
        await prisma.statusHistory.create({
          data: {
            requestId: request.id,
            fromStatusId: submitted.id,
            toStatusId: inReview.id,
            changedByUserId: manager.id,
            note: 'Manager started triage'
          }
        });

        await prisma.statusHistory.create({
          data: {
            requestId: request.id,
            fromStatusId: inReview.id,
            toStatusId: assigned.id,
            changedByUserId: manager.id,
            note:
              'previousTechnicianUsername' in demoRequest
                ? 'Initial assignment'
                : 'assignmentNote' in demoRequest
                  ? demoRequest.assignmentNote
                  : 'Request assigned'
          }
        });

        if ('previousTechnicianUsername' in demoRequest) {
          await prisma.statusHistory.create({
            data: {
              requestId: request.id,
              fromStatusId: assigned.id,
              toStatusId: assigned.id,
              changedByUserId: manager.id,
              note: demoRequest.reassignmentReason
            }
          });
        }

        if (
          demoRequest.statusCode === 'InProgress' ||
          demoRequest.statusCode === 'OnHold' ||
          demoRequest.statusCode === 'Resolved' ||
          demoRequest.statusCode === 'Closed'
        ) {
          await prisma.statusHistory.create({
            data: {
              requestId: request.id,
              fromStatusId: assigned.id,
              toStatusId: inProgress.id,
              changedByUserId: technicianDemo.id,
              note: demoRequest.workLogs[0].note
            }
          });
        }

        if (demoRequest.statusCode === 'OnHold') {
          await prisma.statusHistory.create({
            data: {
              requestId: request.id,
              fromStatusId: inProgress.id,
              toStatusId: onHold.id,
              changedByUserId: technicianDemo.id,
              note: demoRequest.workLogs[1].note
            }
          });
        }

        if (
          demoRequest.statusCode === 'Resolved' ||
          demoRequest.statusCode === 'Closed'
        ) {
          await prisma.statusHistory.create({
            data: {
              requestId: request.id,
              fromStatusId: inProgress.id,
              toStatusId: resolved.id,
              changedByUserId: technicianDemo.id,
              note: demoRequest.completionNote
            }
          });
        }

        if (demoRequest.statusCode === 'Closed') {
          await prisma.statusHistory.create({
            data: {
              requestId: request.id,
              fromStatusId: resolved.id,
              toStatusId: closed.id,
              changedByUserId: manager.id,
              note: demoRequest.closingNote
            }
          });
        }
      } else if (demoRequest.statusCode === 'Rejected') {
        await prisma.statusHistory.create({
          data: {
            requestId: request.id,
            fromStatusId: submitted.id,
            toStatusId: rejected.id,
            changedByUserId: manager.id,
            note: 'Duplicate of an existing request'
          }
        });
      }
    }

    if (
      ['Assigned', 'InProgress', 'OnHold', 'Resolved', 'Closed'].includes(
        demoRequest.statusCode
      ) &&
      'activeTechnicianUsername' in demoRequest
    ) {
      const activeTechnician =
        demoRequest.activeTechnicianUsername === 'technician.beta'
          ? technicianBeta
          : technicianDemo;
      const existingAssignments = await prisma.requestAssignment.findMany({
        where: { requestId: request.id },
        select: { id: true }
      });
      const existingAssignmentIds = existingAssignments.map(
        (assignment) => assignment.id
      );

      if (existingAssignmentIds.length > 0) {
        await prisma.workLog.deleteMany({
          where: { assignmentId: { in: existingAssignmentIds } }
        });
      }

      await prisma.requestAssignment.deleteMany({
        where: { requestId: request.id }
      });

      if ('previousTechnicianUsername' in demoRequest) {
        await prisma.requestAssignment.create({
          data: {
            requestId: request.id,
            technicianId: technicianDemo.id,
            assignedByUserId: manager.id,
            assignmentNote: 'Initial assignment',
            isActive: false,
            unassignedAt: new Date(),
            unassignedByUserId: manager.id,
            unassignmentReason: demoRequest.reassignmentReason
          }
        });
      }

      const activeAssignment = await prisma.requestAssignment.create({
        data: {
            requestId: request.id,
            technicianId: activeTechnician.id,
            assignedByUserId: manager.id,
            assignmentNote: demoRequest.assignmentNote,
            isActive: demoRequest.statusCode !== 'Closed',
            unassignedAt:
              demoRequest.statusCode === 'Closed' ? new Date() : null,
            unassignedByUserId:
              demoRequest.statusCode === 'Closed' ? manager.id : null,
            unassignmentReason:
              demoRequest.statusCode === 'Closed'
                ? demoRequest.closingNote
                : null
          }
        });

      if (
        (demoRequest.statusCode === 'InProgress' ||
          demoRequest.statusCode === 'OnHold' ||
          demoRequest.statusCode === 'Resolved' ||
          demoRequest.statusCode === 'Closed') &&
        'workLogs' in demoRequest
      ) {
        for (const workLog of demoRequest.workLogs) {
          await prisma.workLog.create({
            data: {
              assignmentId: activeAssignment.id,
              loggedByUserId: activeTechnician.id,
              logNote: workLog.note,
              timeSpentMinutes: workLog.minutes
            }
          });
        }

        await prisma.requestAttachment.deleteMany({
          where: {
            requestId: request.id,
            attachmentType: { startsWith: 'TECHNICIAN_EVIDENCE' }
          }
        });

        await prisma.requestAttachment.create({
          data: {
            requestId: request.id,
            uploadedByUserId: activeTechnician.id,
            attachmentType: 'TECHNICIAN_EVIDENCE_BEFORE',
            originalFileName: `${demoRequest.ticketNo}-before.png`,
            storedFilePath: null,
            mimeType: 'image/png',
            fileSizeBytes: BigInt(128 * 1024)
          }
        });
      }
    }
  }

  const sequenceName = `ticket_no_${year}`;
  const sequence = await prisma.appSequence.findUnique({
    where: { name: sequenceName }
  });
  const seedMax = BigInt(demoRequests.length);

  if (!sequence) {
    await prisma.appSequence.create({
      data: { name: sequenceName, value: seedMax }
    });
  } else if (sequence.value < seedMax) {
    await prisma.appSequence.update({
      where: { name: sequenceName },
      data: { value: seedMax }
    });
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
