import { eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";

/** Either the shared pool or a single transaction client (Neon's pooler needs both). */
export type SeedDb = Pick<typeof db, "select" | "insert" | "execute">;
import {
  adminUsers,
  callLogs,
  certificates,
  missionAssignments,
  missions,
  volunteers,
  type AttendanceStatus,
  type CallOutcome,
  type ContactChannel,
} from "@/db/schema";
import { startOfToday } from "@/lib/dates";
import { hashPassword } from "@/lib/password";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Creates the president's account from the environment, once, if no one can sign in yet. */
export async function seedPresident(database: SeedDb = db) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) return;

  const [existing] = await database
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(isNotNull(adminUsers.passwordHash))
    .limit(1);
  if (existing) return;

  await database
    .insert(adminUsers)
    .values({
      fullName: process.env.SEED_ADMIN_NAME?.trim() || "رئيس النادي",
      email,
      role: "president",
      passwordHash: await hashPassword(password),
    })
    .onConflictDoNothing();
}

type SampleVolunteer = [
  name: string,
  gender: "male" | "female",
  birth: string,
  commune: string,
  job: string,
  skills: string[],
  availability: string[],
  blood: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-" | "Unknown",
  status: "active" | "pending" | "inactive",
];

const people: SampleVolunteer[] = [
  ["أمينة بن علي", "female", "2003-04-12", "Oran", "طالبة تمريض", ["First Aid", "Organization"], ["Weekends", "Emergency"], "O-", "active"],
  ["كريم بوزيان", "male", "1997-09-30", "Bir El Djir", "مصوّر مستقل", ["Photography", "Design"], ["Weekends", "Evenings"], "A+", "active"],
  ["سارة منصوري", "female", "2002-01-18", "Es Senia", "طالبة هندسة معمارية", ["Design", "Organization"], ["Evenings"], "B+", "active"],
  ["يوسف حمداني", "male", "1990-06-05", "Oran", "سائق", ["Driving", "Logistics"], ["Emergency", "Weekends"], "O+", "active"],
  ["نور الهدى شريف", "female", "1994-11-23", "Arzew", "أستاذة تعليم ابتدائي", ["Teaching"], ["Weekends"], "AB+", "active"],
  ["محمد الأمين قادري", "male", "2001-02-27", "Aïn Turk", "طالب إعلام آلي", ["Logistics", "Photography"], ["Evenings", "Weekends"], "A-", "active"],
  ["إيمان زروقي", "female", "1992-08-14", "Oran", "ممرضة", ["First Aid"], ["Emergency"], "O+", "active"],
  ["عبد الرحمن تومي", "male", "1995-12-02", "Es Senia", "تقني كهرباء", ["Logistics", "Driving"], ["Weekends"], "B-", "active"],
  ["ليندة عيساوي", "female", "2000-05-09", "Bir El Djir", "طالبة حقوق", ["Organization", "Teaching"], ["Evenings"], "A+", "active"],
  ["رياض مسعودي", "male", "1988-03-21", "Gdyel", "موظف إداري", ["Organization"], ["Weekends"], "O+", "active"],
  ["هاجر بلحاج", "female", "1999-10-11", "Oran", "مصممة غرافيك", ["Design", "Photography"], ["Evenings"], "Unknown", "active"],
  ["أيوب سعيدي", "male", "2001-07-19", "Mers El Kébir", "طالب طب", ["First Aid", "Teaching"], ["Weekends", "Emergency"], "AB-", "active"],
  ["مريم فلاح", "female", "1985-01-30", "Aïn Turk", "حرفية", ["Logistics"], ["Weekends"], "A+", "active"],
  ["Bilal Cherif", "male", "1991-04-25", "Arzew", "Technicien HSE", ["First Aid", "Driving"], ["Emergency"], "O-", "active"],
  ["وليد درويش", "male", "1987-09-08", "Oran", "تاجر", ["Driving", "Logistics"], ["Emergency", "Evenings"], "B+", "active"],
  ["Yasmine Kaci", "female", "2002-12-15", "Bir El Djir", "Étudiante en traduction", ["Teaching", "Organization"], ["Weekends", "Evenings"], "A+", "active"],
  ["حسين مقراني", "male", "1960-02-03", "Sidi Chami", "متقاعد", ["Teaching", "Driving"], ["Evenings"], "O+", "active"],
  ["خديجة بن عودة", "female", "2004-06-17", "Boutlelis", "طالبة بيولوجيا", ["First Aid"], ["Weekends"], "A+", "pending"],
  ["زكرياء بلقايد", "male", "2005-03-02", "Oran", "طالب", ["Photography"], ["Weekends", "Evenings"], "Unknown", "pending"],
  ["أسماء حداد", "female", "1996-08-28", "Es Senia", "مهندسة برمجيات", ["Design", "Teaching"], ["Evenings"], "O+", "pending"],
  ["سفيان عمراني", "male", "1993-05-13", "Hassi Bounif", "عامل بناء", ["Logistics"], ["Emergency", "Weekends"], "B+", "pending"],
  ["دعاء سليماني", "female", "2010-02-20", "Bir El Djir", "تلميذة ثانوي", ["Organization"], ["Weekends"], "A-", "pending"],
  ["توفيق رحماني", "male", "1989-11-04", "Oran", "محاسب", ["Organization"], ["Evenings"], "AB+", "inactive"],
  ["نسرين عبدي", "female", "1998-07-07", "Misserghin", "صيدلانية", ["First Aid"], ["Weekends"], "O+", "inactive"],
];

type SampleMission = {
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  pillar: "volunteering" | "citizenship" | "civil_society";
  location: string;
  /** Days from today, start hour and length in hours. */
  when: [days: number, hour: number, length: number];
  spots: number;
  hours: number;
  status: "draft" | "open" | "full" | "completed";
  cover: string;
  /** Volunteer numbers (1-based, matching `people`) by attendance. */
  team: Partial<Record<AttendanceStatus, number[]>>;
  certificates?: boolean;
};

/** Saturday, the middle of the Algerian weekend, `weeks` from the coming one. */
function saturday(weeks: number): number {
  const today = new Date(startOfToday().getTime() + HOUR).getUTCDay();
  const untilSaturday = (6 - today + 7) % 7;
  // The coming Saturday must leave room for the urgent mission before it.
  return untilSaturday + (untilSaturday < 4 ? 7 : 0) + weeks * 7;
}

const sampleMissions = (): SampleMission[] => [
  {
    titleAr: "حملة تبرّع بالدم",
    titleEn: "Blood donation drive",
    descriptionAr:
      "نستقبل المتبرعين ونرافقهم أثناء الانتظار ونوزّع المشروبات والوجبات الخفيفة.\n\nأحضر بطاقة هويتك إن أردت التبرع أنت أيضًا، وتناول فطورًا كاملًا قبل المجيء.",
    descriptionEn:
      "Welcome donors, keep them company while they wait and hand out drinks and snacks.\n\nBring your ID card if you want to donate too, and eat a full breakfast before you come.",
    pillar: "volunteering",
    location: "مركز حقن الدم، وهران (CTS Oran)",
    when: [2, 9, 4],
    spots: 16,
    hours: 4,
    status: "open",
    cover: "/images/missions/blood-drive.jpg",
    team: { confirmed: [1, 4, 7, 10, 12, 14, 17], applied: [16, 18] },
  },
  {
    titleAr: "تنظيف شاطئ الأندلسيات",
    titleEn: "Les Andalouses beach clean-up",
    descriptionAr:
      "نجمع البلاستيك على طول الشاطئ ونفرزه قبل نقله إلى مركز الرسكلة.\n\nنوفّر القفازات والأكياس. أحضر قبعة وماء وحذاء مغلقًا.",
    descriptionEn:
      "We collect plastic along the beach and sort it before it goes to recycling.\n\nGloves and bags are provided. Bring a hat, water and closed shoes.",
    pillar: "citizenship",
    location: "شاطئ الأندلسيات (Les Andalouses)",
    when: [saturday(0), 8, 4],
    spots: 30,
    hours: 4,
    status: "open",
    cover: "/images/missions/beach-cleanup.jpg",
    team: { confirmed: [2, 3, 4, 6, 8, 9, 11, 13, 15, 16], applied: [5, 19] },
  },
  {
    titleAr: "تحضير 200 قفة للعائلات",
    titleEn: "Packing 200 food parcels for families",
    descriptionAr:
      "نرتّب المواد الغذائية في قفف جاهزة للتوزيع، ثم نحمّلها في السيارات.\n\nعمل خفيف يناسب الجميع. نبدأ في الوقت لأن التوزيع ينطلق في المساء نفسه.",
    descriptionEn:
      "We pack groceries into parcels ready for delivery, then load them into the vans.\n\nLight work that suits everyone. We start on time because deliveries leave the same evening.",
    pillar: "volunteering",
    location: "مقر الجمعية، وهران",
    when: [saturday(1), 14, 3],
    spots: 14,
    hours: 3,
    status: "open",
    cover: "/images/missions/food-parcels.jpg",
    team: { confirmed: [1, 3, 4, 5, 7, 8, 10, 12, 13, 14, 15, 17] },
  },
  {
    titleAr: "ورشة الإسعافات الأولية",
    titleEn: "First-aid workshop",
    descriptionAr:
      "تدريب عملي على الإنعاش القلبي ووضعية الإفاقة ووقف النزيف، يقدّمه ممرضون متطوعون.\n\nلا تحتاج إلى أي خبرة سابقة.",
    descriptionEn:
      "Hands-on practice in CPR, the recovery position and stopping bleeding, led by volunteer nurses.\n\nNo experience needed.",
    pillar: "civil_society",
    location: "دار الشباب، السانية (Es Senia)",
    when: [saturday(1) + 4, 17, 2.5],
    spots: 15,
    hours: 2.5,
    status: "open",
    cover: "/images/missions/first-aid.jpg",
    team: { confirmed: [2, 5, 6, 9, 11, 16], applied: [18, 20] },
  },
  {
    titleAr: "تشجير سفح مرجاجو",
    titleEn: "Planting trees on Murdjadjo",
    descriptionAr:
      "نغرس 300 شتلة صنوبر حلبي مع أعوان الغابات.\n\nارتدِ ملابس لا تخشى عليها التراب، وأحضر ماء ووجبة خفيفة. النقل متوفر من وسط المدينة.",
    descriptionEn:
      "We plant 300 Aleppo pine seedlings with the forest rangers.\n\nWear clothes you don't mind getting dirty, and bring water and a snack. Transport leaves from the city centre.",
    pillar: "citizenship",
    location: "غابة مرجاجو، وهران (Murdjadjo)",
    when: [saturday(2), 8, 5],
    spots: 35,
    hours: 5,
    status: "open",
    cover: "/images/missions/tree-planting.jpg",
    team: { confirmed: [4, 6, 8, 10], applied: [21] },
  },
  {
    titleAr: "طلاء مدرسة ابتدائية",
    titleEn: "Painting a primary school",
    descriptionAr:
      "نعيد طلاء ستة أقسام والساحة قبل عودة التلاميذ.\n\nنوفّر الطلاء والأدوات. أحضر ملابس قديمة.",
    descriptionEn:
      "We repaint six classrooms and the yard before pupils return.\n\nPaint and tools are provided. Bring old clothes.",
    pillar: "citizenship",
    location: "مدرسة ابتدائية، بئر الجير (Bir El Djir)",
    when: [saturday(0) + 5, 9, 6],
    spots: 9,
    hours: 6,
    status: "full",
    cover: "/images/missions/school-painting.jpg",
    team: { confirmed: [2, 3, 6, 8, 9, 11, 13, 15, 17] },
  },
  {
    titleAr: "ورشة: أطلق مبادرة في حيّك",
    titleEn: "Workshop: start an initiative in your neighbourhood",
    descriptionAr: "كيف تحوّل فكرة إلى مبادرة: الفريق، الترخيص، التمويل والتواصل.",
    descriptionEn: "How to turn an idea into an initiative: team, permits, funding and communication.",
    pillar: "civil_society",
    location: "مقر الجمعية، وهران",
    when: [saturday(4), 10, 3],
    spots: 20,
    hours: 3,
    status: "draft",
    cover: "/images/missions/workshop.jpg",
    team: {},
  },
  {
    titleAr: "زيارة دار المسنين",
    titleEn: "Afternoon at the elderly home",
    descriptionAr: "جلسة قهوة وألعاب وحديث مع نزلاء الدار، مع قياس الضغط لمن يرغب.",
    descriptionEn: "Coffee, games and conversation with the residents, with blood pressure checks for anyone who wants one.",
    pillar: "volunteering",
    location: "دار المسنين، وهران",
    when: [saturday(-3), 14, 2.5],
    spots: 8,
    hours: 2.5,
    status: "completed",
    cover: "/images/missions/elderly-visit.jpg",
    team: { attended: [1, 2, 7, 9, 12, 14, 16], no_show: [13] },
  },
  {
    titleAr: "دعم مدرسي قبل الاختبارات",
    titleEn: "Homework support before exams",
    descriptionAr: "مراجعة الرياضيات واللغات مع تلاميذ المتوسط في مجموعات صغيرة.",
    descriptionEn: "Maths and language revision with middle-school pupils in small groups.",
    pillar: "civil_society",
    location: "دار الشباب، السانية (Es Senia)",
    when: [saturday(-6), 9, 3],
    spots: 8,
    hours: 3,
    status: "completed",
    cover: "/images/missions/study-support.jpg",
    team: { attended: [3, 5, 9, 11, 12, 16, 17] },
    certificates: true,
  },
  {
    titleAr: "غرس أشجار في مسرغين",
    titleEn: "Tree planting in Misserghin",
    descriptionAr: "غرس شتلات على جانبي طريق المدرسة مع سكان الحي.",
    descriptionEn: "Planting seedlings along the school road with the neighbours.",
    pillar: "citizenship",
    location: "مسرغين (Misserghin)",
    when: [saturday(-8), 8, 5],
    spots: 12,
    hours: 5,
    status: "completed",
    cover: "/images/missions/tree-planting-misserghin.jpg",
    team: { attended: [2, 4, 6, 8, 10, 13, 15, 17, 24, 11] },
    certificates: true,
  },
  {
    titleAr: "تنظيف حديقة سيدي امحمد",
    titleEn: "Sidi M'hamed park clean-up",
    descriptionAr: "جمع النفايات وإصلاح المقاعد مع عمال البلدية.",
    descriptionEn: "Collecting litter and repairing benches with the municipal crew.",
    pillar: "citizenship",
    location: "حديقة سيدي امحمد، وهران",
    when: [saturday(-10), 8, 4],
    spots: 12,
    hours: 4,
    status: "completed",
    cover: "/images/missions/park-cleanup.jpg",
    team: { attended: [1, 2, 4, 6, 8, 10, 13, 15, 23], no_show: [5] },
  },
];

/** [volunteer, mission index or null, by the president?, channel, outcome, hours ago, note] */
type SampleCall = [number, number | null, boolean, ContactChannel, CallOutcome, number, string?];

const sampleCalls: SampleCall[] = [
  [1, 0, false, "phone_call", "confirmed", 5, "تحضر مع زميلتها من المعهد."],
  [4, 0, false, "phone_call", "confirmed", 6, "يمكنه نقل العتاد بسيارته."],
  [7, 0, false, "phone_call", "confirmed", 26],
  [16, 0, false, "phone_call", "no_answer", 3],
  [18, null, true, "whatsapp", "busy_call_later", 4, "لديها امتحان، نتصل بها مساء الخميس."],
  [19, null, false, "phone_call", "no_answer", 8],
  [5, 1, false, "whatsapp", "busy_call_later", 30, "تؤكد بعد معرفة جدول الدروس."],
  [2, 1, true, "phone_call", "confirmed", 50, "سيتكفل بالتصوير."],
  [11, 1, false, "whatsapp", "confirmed", 52],
  [15, 2, false, "phone_call", "confirmed", 73],
  [12, 2, false, "phone_call", "confirmed", 74],
  [17, 4, true, "phone_call", "declined", 98, "الموعد يصادف سفره."],
  [23, null, false, "phone_call", "wrong_number", 240],
  [24, null, true, "phone_call", "declined", 310, "انتقلت للعمل في ولاية أخرى حاليًا."],
  [9, 5, false, "phone_call", "confirmed", 120],
  [10, 0, true, "phone_call", "confirmed", 27],
];

/**
 * Fills an empty database so every screen has something to show. All of it is
 * flagged is_sample and the president can remove it in one step from the Team
 * page. The numbers use the unallocated 0500 range, so no one real is called.
 */
export async function seedSampleData(database: SeedDb) {
  const today = startOfToday().getTime();
  const now = Date.now();
  const year = new Date().getFullYear();

  {
    const tx = database;
    const [president] = await tx
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.role, "president"))
      .limit(1);

    const [coordinator] = await tx
      .insert(adminUsers)
      .values([
        { fullName: "نادية بلقاسم", email: "nadia@ajas.test", role: "coordinator", isSample: true },
        { fullName: "أنيس مراد", email: "anis@ajas.test", role: "media", isSample: true },
      ])
      .returning({ id: adminUsers.id });

    const plans = sampleMissions();

    const hours = new Map<number, number>();
    for (const plan of plans) {
      for (const n of plan.team.attended ?? []) hours.set(n, (hours.get(n) ?? 0) + plan.hours);
    }

    const volunteerRows = await tx
      .insert(volunteers)
      .values(
        people.map(([fullName, gender, birthDate, commune, job, skills, availability, bloodGroup, status], i) => ({
          fullName,
          gender,
          birthDate,
          commune,
          academicOrJob: job,
          skills,
          availability,
          bloodGroup,
          status,
          phone: `+2135${String(i + 1).padStart(8, "0")}`,
          memberCode: `AJAS-${100001 + i}`,
          hasWhatsapp: i !== 16,
          totalHours: hours.get(i + 1) ?? 0,
          isSample: true,
          createdAt: new Date(status === "pending" ? now - (i - 16) * 9 * HOUR : now - (118 - i) * DAY),
        })),
      )
      .returning({ id: volunteers.id });
    const volunteerId = (n: number) => volunteerRows[n - 1].id;

    const missionRows = await tx
      .insert(missions)
      .values(
        plans.map((plan) => {
          const startsAt = new Date(today + plan.when[0] * DAY + plan.when[1] * HOUR);
          return {
            titleAr: plan.titleAr,
            titleEn: plan.titleEn,
            descriptionAr: plan.descriptionAr,
            descriptionEn: plan.descriptionEn,
            pillar: plan.pillar,
            location: plan.location,
            startsAt,
            endsAt: new Date(startsAt.getTime() + plan.when[2] * HOUR),
            spotsNeeded: plan.spots,
            hoursValue: plan.hours,
            status: plan.status,
            coverImageUrl: plan.cover,
            createdBy: coordinator.id,
            isSample: true,
          };
        }),
      )
      .returning({ id: missions.id, startsAt: missions.startsAt });

    await tx.insert(missionAssignments).values(
      plans.flatMap((plan, m) =>
        (Object.entries(plan.team) as [AttendanceStatus, number[]][]).flatMap(([attendance, members]) =>
          members.map((n, order) => ({
            missionId: missionRows[m].id,
            volunteerId: volunteerId(n),
            attendance,
            hoursAwarded: attendance === "attended" ? plan.hours : 0,
            checkedInAt:
              attendance === "attended"
                ? new Date(missionRows[m].startsAt.getTime() + (order * 3 - 12) * 60 * 1000)
                : null,
          })),
        ),
      ),
    );

    await tx.insert(callLogs).values(
      sampleCalls.map(([n, mission, byPresident, channel, outcome, hoursAgo, note]) => ({
        volunteerId: volunteerId(n),
        missionId: mission === null ? null : missionRows[mission].id,
        adminId: byPresident && president ? president.id : coordinator.id,
        channel,
        outcome,
        note: note ?? null,
        calledAt: new Date(now - hoursAgo * HOUR),
      })),
    );

    let serial = 10001;
    const certificateRows = plans.flatMap((plan, m) =>
      plan.certificates
        ? (plan.team.attended ?? []).map((n) => ({
            verificationCode: `CERT-AJAS-${year}-${serial++}`,
            volunteerId: volunteerId(n),
            missionId: missionRows[m].id,
            title: plan.titleAr,
            hoursCertified: plan.hours,
            issuedAt: new Date(missionRows[m].startsAt.getTime() + 2 * DAY).toISOString().slice(0, 10),
            issuedBy: president?.id ?? coordinator.id,
          }))
        : [],
    );
    await tx.insert(certificates).values(certificateRows);
  }
}

export async function isEmpty(database: SeedDb = db): Promise<boolean> {
  const { rows } = await database.execute<{ empty: boolean }>(
    sql`select not exists (select 1 from ${volunteers}) and not exists (select 1 from ${missions}) as empty`,
  );
  return rows[0].empty;
}
