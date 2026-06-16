import { PrismaClient, type RequestStatus } from '@prisma/client';

import { REQUEST_STATUS_CODES, type RequestStatusCode } from '../src/common/constants/request-statuses.constant';

const prisma = new PrismaClient();
const PERF_TICKET_PREFIX = `PERF-${new Date().getUTCFullYear()}-`;
const TARGET_REQUEST_COUNT = 200;

const statusDistribution: Array<{ code: RequestStatusCode; count: number }> = [
  { code: 'Submitted', count: 40 },
  { code: 'InReview', count: 30 },
  { code: 'Assigned', count: 35 },
  { code: 'InProgress', count: 25 },
  { code: 'OnHold', count: 10 },
  { code: 'Resolved', count: 20 },
  { code: 'Closed', count: 18 },
  { code: 'Rejected', count: 22 }
];

async function main() {
  await deleteExistingPerformanceRequests();

  const [employees, technicians, manager, locations, categories, priorities, statuses] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: { code: 'EMPLOYEE' }, accountStatus: 'Active' },
        orderBy: { username: 'asc' }
      }),
      prisma.user.findMany({
        where: { role: { code: 'TECHNICIAN' }, accountStatus: 'Active' },
        orderBy: { username: 'asc' }
      }),
      prisma.user.findFirst({
        where: { role: { code: 'MANAGER' }, accountStatus: 'Active' },
        orderBy: { username: 'asc' }
      }),
      prisma.location.findMany({ orderBy: [{ floorNo: 'asc' }, { roomCode: 'asc' }] }),
      prisma.requestCategory.findMany({ orderBy: { code: 'asc' } }),
      prisma.priorityLevel.findMany({ orderBy: { weight: 'asc' } }),
      prisma.requestStatus.findMany()
    ]);

  if (
    employees.length === 0 ||
    technicians.length === 0 ||
    !manager ||
    locations.length === 0 ||
    categories.length === 0 ||
    priorities.length === 0 ||
    statuses.length !== REQUEST_STATUS_CODES.length
  ) {
    throw new Error(
      'Run the canonical demo seed before seed:perf so users and master data exist.'
    );
  }

  const statusByCode = new Map(statuses.map((status) => [status.code, status]));
  let sequence = 1;
  let overdueCount = 0;
  let workLogCount = 0;
  let attachmentCount = 0;

  for (const bucket of statusDistribution) {
    for (let bucketIndex = 0; bucketIndex < bucket.count; bucketIndex += 1) {
      const request = await prisma.maintenanceRequest.create({
        data: {
          requesterId: pick(employees, sequence).id,
          locationId: pick(locations, sequence).id,
          reportedCategoryId: pick(categories, sequence).id,
          reportedPriorityId: pick(priorities, sequence).id,
          categoryId: isTriagedStatus(bucket.code) ? pick(categories, sequence + 1).id : null,
          priorityId: isTriagedStatus(bucket.code) ? pick(priorities, sequence + 1).id : null,
          currentStatusId: statusByCode.get(bucket.code)!.id,
          ticketNo: `${PERF_TICKET_PREFIX}${sequence.toString().padStart(6, '0')}`,
          title: `Performance seed request ${sequence}`,
          description:
            'Synthetic performance baseline data for Slice 10 dashboard, list, and report measurements.',
          dueAt: buildDueDate(bucket.code, sequence, overdueCount < 50),
          createdAt: new Date(Date.now() - sequence * 60 * 60 * 1000)
        }
      });

      if (request.dueAt && request.dueAt.getTime() < Date.now()) {
        overdueCount += 1;
      }

      await seedStatusHistory({
        requestId: request.id,
        finalStatus: bucket.code,
        statuses: statusByCode,
        managerId: manager.id,
        requesterId: request.requesterId,
        technicianId: pick(technicians, sequence).id,
        sequence
      });

      if (isAssignedStatus(bucket.code)) {
        const activeAssignment = bucket.code !== 'Closed';
        const assignment = await prisma.requestAssignment.create({
          data: {
            requestId: request.id,
            technicianId: pick(technicians, sequence).id,
            assignedByUserId: manager.id,
            assignmentNote: `Performance assignment ${sequence}`,
            isActive: activeAssignment,
            unassignedAt: activeAssignment ? null : new Date(),
            unassignedByUserId: activeAssignment ? null : manager.id,
            unassignmentReason: activeAssignment
              ? null
              : 'Closed during performance data setup.'
          }
        });

        if (workLogCount < 40 && supportsWorkLogs(bucket.code)) {
          const logsForRequest = (sequence % 3) + 1;

          for (let index = 0; index < logsForRequest; index += 1) {
            await prisma.workLog.create({
              data: {
                assignmentId: assignment.id,
                loggedByUserId: assignment.technicianId,
                logNote: `Performance work log ${index + 1} for ${request.ticketNo}`,
                timeSpentMinutes: 15 + index * 10
              }
            });
          }

          workLogCount += 1;
        }
      }

      if (attachmentCount < 30 && sequence % 6 === 0) {
        const attachmentsForRequest = (sequence % 2) + 1;

        for (let index = 0; index < attachmentsForRequest; index += 1) {
          await prisma.requestAttachment.create({
            data: {
              requestId: request.id,
              uploadedByUserId: request.requesterId,
              attachmentType:
                index === 0 ? 'REQUESTER_EVIDENCE' : 'TECHNICIAN_EVIDENCE_OTHER',
              originalFileName: `${request.ticketNo}-${index + 1}.png`,
              storedFilePath: null,
              mimeType: 'image/png',
              fileSizeBytes: BigInt((128 + index * 64) * 1024)
            }
          });
        }

        attachmentCount += 1;
      }

      sequence += 1;
    }
  }

  await prisma.appSequence.upsert({
    where: { name: `ticket_no_${new Date().getUTCFullYear()}` },
    update: {},
    create: { name: `ticket_no_${new Date().getUTCFullYear()}`, value: BigInt(0) }
  });

  console.info(
    `Performance seed completed: ${TARGET_REQUEST_COUNT} requests, ${overdueCount} overdue, ${workLogCount} with work logs, ${attachmentCount} with attachments.`
  );
}

async function deleteExistingPerformanceRequests() {
  const existing = await prisma.maintenanceRequest.findMany({
    where: { ticketNo: { startsWith: PERF_TICKET_PREFIX } },
    select: { id: true }
  });
  const requestIds = existing.map((request) => request.id);

  if (requestIds.length === 0) {
    return;
  }

  const assignmentIds = (
    await prisma.requestAssignment.findMany({
      where: { requestId: { in: requestIds } },
      select: { id: true }
    })
  ).map((assignment) => assignment.id);

  await prisma.$transaction([
    prisma.notification.deleteMany({ where: { requestId: { in: requestIds } } }),
    prisma.requestComment.deleteMany({ where: { requestId: { in: requestIds } } }),
    prisma.requestAttachment.deleteMany({ where: { requestId: { in: requestIds } } }),
    prisma.statusHistory.deleteMany({ where: { requestId: { in: requestIds } } }),
    prisma.workLog.deleteMany({ where: { assignmentId: { in: assignmentIds } } }),
    prisma.requestAssignment.deleteMany({ where: { requestId: { in: requestIds } } }),
    prisma.maintenanceRequest.deleteMany({ where: { id: { in: requestIds } } })
  ]);
}

async function seedStatusHistory({
  finalStatus,
  managerId,
  requestId,
  requesterId,
  sequence,
  statuses,
  technicianId
}: {
  finalStatus: RequestStatusCode;
  managerId: bigint;
  requestId: bigint;
  requesterId: bigint;
  sequence: number;
  statuses: Map<string, RequestStatus>;
  technicianId: bigint;
}) {
  const trail = statusTrail(finalStatus);
  let previousStatusId: bigint | null = null;

  for (const [index, code] of trail.entries()) {
    const status = statuses.get(code);

    if (!status) {
      throw new Error(`Missing request status ${code}`);
    }

    await prisma.statusHistory.create({
      data: {
        requestId,
        fromStatusId: previousStatusId,
        toStatusId: status.id,
        changedByUserId:
          index === 0
            ? requesterId
            : ['Assigned', 'InReview', 'Rejected', 'Closed'].includes(code)
              ? managerId
              : technicianId,
        note: `Performance ${code} transition for request ${sequence}`,
        changedAt: new Date(Date.now() - (trail.length - index) * 60 * 60 * 1000)
      }
    });

    previousStatusId = status.id;

    if (sequence % 5 !== 0 && index >= 1) {
      break;
    }
  }
}

function statusTrail(finalStatus: RequestStatusCode): RequestStatusCode[] {
  if (finalStatus === 'Submitted') {
    return ['Submitted'];
  }

  if (finalStatus === 'InReview') {
    return ['Submitted', 'InReview'];
  }

  if (finalStatus === 'Rejected') {
    return ['Submitted', 'Rejected'];
  }

  const trail: RequestStatusCode[] = ['Submitted', 'InReview', 'Assigned'];

  if (['InProgress', 'OnHold', 'Resolved', 'Closed'].includes(finalStatus)) {
    trail.push('InProgress');
  }

  if (finalStatus === 'OnHold') {
    trail.push('OnHold');
  }

  if (['Resolved', 'Closed'].includes(finalStatus)) {
    trail.push('Resolved');
  }

  if (finalStatus === 'Closed') {
    trail.push('Closed');
  }

  return trail;
}

function buildDueDate(
  status: RequestStatusCode,
  sequence: number,
  shouldBeOverdue: boolean
) {
  if (status === 'Submitted' || status === 'Rejected') {
    return null;
  }

  const offsetHours = shouldBeOverdue ? -(4 + (sequence % 48)) : 24 + (sequence % 96);

  return new Date(Date.now() + offsetHours * 60 * 60 * 1000);
}

function isTriagedStatus(status: RequestStatusCode) {
  return status !== 'Submitted' && status !== 'Rejected';
}

function isAssignedStatus(status: RequestStatusCode) {
  return ['Assigned', 'InProgress', 'OnHold', 'Resolved', 'Closed'].includes(status);
}

function supportsWorkLogs(status: RequestStatusCode) {
  return ['InProgress', 'OnHold', 'Resolved', 'Closed'].includes(status);
}

function pick<TItem>(items: TItem[], sequence: number) {
  return items[(sequence - 1) % items.length];
}

main()
  .catch((error) => {
    console.error('Performance seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
