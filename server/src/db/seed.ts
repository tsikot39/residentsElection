import { prisma } from './prisma.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Seeding database with realistic sample data...');

  // Clear existing data
  await prisma.auditLog.deleteMany();
  await prisma.candidateQA.deleteMany();
  await prisma.rankedVote.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.election.deleteMany();
  await prisma.user.deleteMany();

  // Create admin users
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin1 = await prisma.user.create({
    data: {
      email: 'admin@hospital.com',
      password: adminPassword,
      name: 'Sarah Chen',
      role: 'ADMIN',
      emailVerified: true,
    },
  });

  const admin2 = await prisma.user.create({
    data: {
      email: 'elections.admin@hospital.com',
      password: adminPassword,
      name: 'Michael Torres',
      role: 'ADMIN',
      emailVerified: true,
    },
  });

  // Create sample voters (20 voters with diverse backgrounds)
  const voterPassword = await bcrypt.hash('password123', 10);
  
  const departments = [
    'Internal Medicine', 'Pediatrics', 'Surgery', 'Emergency Medicine', 
    'Cardiology', 'Neurology', 'Orthopedics', 'Radiology',
    'Anesthesiology', 'Psychiatry', 'Dermatology', 'Oncology'
  ];

  const voters = [];
  const voterNames = [
    'Dr. John Doe', 'Dr. Jane Smith', 'Dr. Robert Lee', 'Dr. Emily Brown',
    'Dr. David Martinez', 'Dr. Lisa Anderson', 'Dr. James Wilson', 'Dr. Maria Garcia',
    'Dr. Christopher Taylor', 'Dr. Jennifer Moore', 'Dr. Daniel Jackson', 'Dr. Michelle White',
    'Dr. Ryan Thompson', 'Dr. Amanda Harris', 'Dr. Kevin Clark', 'Dr. Rachel Lewis',
    'Dr. Brandon Walker', 'Dr. Nicole Hall', 'Dr. Eric Young', 'Dr. Stephanie King'
  ];

  for (let i = 0; i < 20; i++) {
    const voter = await prisma.user.create({
      data: {
        email: `voter${i + 1}@hospital.com`,
        password: voterPassword,
        name: voterNames[i],
        role: 'VOTER',
        department: departments[i % departments.length],
        yearOfResidency: (i % 5) + 1,
        emailVerified: true,
      },
    });
    voters.push(voter);
  }

  // Create candidates (12 candidates)
  const candidateNames = [
    { name: 'Dr. Alice Johnson', dept: 'Surgery', year: 4 },
    { name: 'Dr. Bob Williams', dept: 'Emergency Medicine', year: 5 },
    { name: 'Dr. Carol Davis', dept: 'Cardiology', year: 3 },
    { name: 'Dr. Frank Miller', dept: 'Internal Medicine', year: 4 },
    { name: 'Dr. Grace Kim', dept: 'Pediatrics', year: 3 },
    { name: 'Dr. Henry Chang', dept: 'Neurology', year: 5 },
    { name: 'Dr. Isabel Rodriguez', dept: 'Orthopedics', year: 4 },
    { name: 'Dr. Jack Peterson', dept: 'Radiology', year: 3 },
    { name: 'Dr. Karen Bennett', dept: 'Anesthesiology', year: 4 },
    { name: 'Dr. Luke Sanders', dept: 'Psychiatry', year: 5 },
    { name: 'Dr. Maya Patel', dept: 'Dermatology', year: 3 },
    { name: 'Dr. Nathan Hughes', dept: 'Oncology', year: 4 }
  ];

  const candidates = [];
  for (let i = 0; i < candidateNames.length; i++) {
    const candidate = await prisma.user.create({
      data: {
        email: `candidate${i + 1}@hospital.com`,
        password: voterPassword,
        name: candidateNames[i].name,
        role: 'CANDIDATE',
        department: candidateNames[i].dept,
        yearOfResidency: candidateNames[i].year,
        emailVerified: true,
      },
    });
    candidates.push(candidate);
  }

  console.log('✅ Created 2 admins, 20 voters, and 12 candidates');

  // Create ACTIVE election (current)
  const activeElection = await prisma.election.create({
    data: {
      title: '2026 Resident Leadership Election',
      description: 'Annual election for resident leadership positions. All residents are encouraged to participate and vote for each position.',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      status: 'ACTIVE',
      positions: ['President', 'Vice President', 'Secretary', 'Treasurer'],
      eligibilityRules: {
        minYearOfResidency: 2,
        allowedDepartments: [],
      },
    },
  });

  // Create candidates for active election
  const manifestos = [
    'I am committed to improving resident work-life balance and advocating for better training opportunities. With years of experience, I understand the challenges we face daily.',
    'My focus will be on enhancing educational programs and creating a supportive learning environment. I bring leadership experience and a passion for teaching.',
    'I will prioritize wellness initiatives and ensure every resident voice is heard. Together, we can create positive change in our program.',
    'As your representative, I will work tirelessly to improve communication between residents and administration, ensuring our concerns are addressed.',
    'My platform centers on improving research opportunities and securing better funding for resident projects. Let\'s advance our academic mission together.',
    'I pledge to advocate for fair scheduling, adequate rest periods, and improved working conditions for all residents.',
  ];

  const activeCandidates = [];
  
  // President position (4 candidates)
  for (let i = 0; i < 4; i++) {
    const candidateProfile = await prisma.candidate.create({
      data: {
        userId: candidates[i].id,
        electionId: activeElection.id,
        position: 'President',
        manifesto: manifestos[i],
      },
    });
    activeCandidates.push(candidateProfile);
  }

  // Vice President (3 candidates)
  for (let i = 4; i < 7; i++) {
    const candidateProfile = await prisma.candidate.create({
      data: {
        userId: candidates[i].id,
        electionId: activeElection.id,
        position: 'Vice President',
        manifesto: manifestos[i % manifestos.length],
      },
    });
    activeCandidates.push(candidateProfile);
  }

  // Secretary (2 candidates)
  for (let i = 7; i < 9; i++) {
    await prisma.candidate.create({
      data: {
        userId: candidates[i].id,
        electionId: activeElection.id,
        position: 'Secretary',
        manifesto: manifestos[i % manifestos.length],
      },
    });
  }

  // Treasurer (2 candidates)
  for (let i = 9; i < 11; i++) {
    await prisma.candidate.create({
      data: {
        userId: candidates[i].id,
        electionId: activeElection.id,
        position: 'Treasurer',
        manifesto: manifestos[i % manifestos.length],
      },
    });
  }

  // Add votes from voters (simulate realistic voting)
  // First 15 voters have voted (75% participation)
  for (let i = 0; i < 15; i++) {
    // Random vote for President
    const randomPresidentCandidate = activeCandidates[Math.floor(Math.random() * 4)];
    await prisma.vote.create({
      data: {
        voterId: voters[i].id,
        electionId: activeElection.id,
        candidateId: randomPresidentCandidate.id,
        position: 'President',
        verificationCode: `VOTE-${Date.now()}-${i}`,
      },
    });
  }

  console.log('✅ Created active election with 11 candidates and 15 votes');

  // Create COMPLETED election (past)
  const completedElection = await prisma.election.create({
    data: {
      title: '2025 Mid-Year Leadership Election',
      description: 'Special election to fill vacant leadership positions for the remainder of 2025.',
      startDate: new Date('2025-06-01'),
      endDate: new Date('2025-12-31'),
      status: 'COMPLETED',
      positions: ['President', 'Secretary'],
    },
  });

  // Create candidates for completed election
  const completedCandidates = [];
  for (let i = 0; i < 4; i++) {
    const candidateProfile = await prisma.candidate.create({
      data: {
        userId: candidates[i].id,
        electionId: completedElection.id,
        position: i < 2 ? 'President' : 'Secretary',
        manifesto: manifestos[i],
      },
    });
    completedCandidates.push(candidateProfile);
  }

  // All 20 voters voted in completed election (100% participation)
  for (let i = 0; i < 20; i++) {
    const randomCandidate = completedCandidates[i % completedCandidates.length];
    await prisma.vote.create({
      data: {
        voterId: voters[i].id,
        electionId: completedElection.id,
        candidateId: randomCandidate.id,
        position: randomCandidate.position,
        verificationCode: `VOTE-PAST-${Date.now()}-${i}`,
      },
    });
  }

  console.log('✅ Created completed election with 4 candidates and 20 votes');

  // Create UPCOMING election (future)
  const upcomingElection = await prisma.election.create({
    data: {
      title: '2027 Annual Leadership Election',
      description: 'Planning for next year\'s leadership election. Positions and dates to be finalized.',
      startDate: new Date('2027-01-01'),
      endDate: new Date('2027-12-31'),
      status: 'UPCOMING',
      positions: ['President', 'Vice President', 'Secretary', 'Treasurer', 'Social Chair'],
      votingType: 'RANKED_CHOICE',
      eligibilityRules: {
        minYearOfResidency: 3,
        allowedDepartments: [],
      },
    },
  });

  // Add 1 candidate to upcoming election
  await prisma.candidate.create({
    data: {
      userId: candidates[11].id,
      electionId: upcomingElection.id,
      position: 'President',
      manifesto: 'Early submission for 2027 election. Looking forward to serving our resident community.',
    },
  });

  console.log('✅ Created upcoming election (ranked-choice) with 1 candidate');

  // Create candidate Q&A entries for active election
  await prisma.candidateQA.create({
    data: {
      candidateId: activeCandidates[0].id,
      question: 'What specific changes would you implement to improve resident work-life balance?',
      answer: 'I would work with administration to implement stricter limits on consecutive work hours and advocate for better on-call scheduling rotation. Additionally, I would push for more mental health resources and wellness programs.',
      askedBy: 'Dr. Emily Brown',
    },
  });

  await prisma.candidateQA.create({
    data: {
      candidateId: activeCandidates[0].id,
      question: 'How do you plan to address the concerns about educational opportunities?',
      answer: 'By establishing a quarterly feedback system with program directors and creating a resident-led committee to identify gaps in training. I would also work to secure funding for more conference attendance opportunities.',
      askedBy: 'Dr. James Wilson',
    },
  });

  await prisma.candidateQA.create({
    data: {
      candidateId: activeCandidates[1].id,
      question: 'What leadership experience do you bring to this position?',
      answer: 'I served as Chief Resident in my previous program and have led multiple quality improvement initiatives. I also coordinated our department\'s grand rounds for two years.',
      askedBy: 'Dr. Michelle White',
    },
  });

  console.log('✅ Created 3 candidate Q&A entries');

  // Create audit logs for important actions
  const auditActions = [
    { action: 'USER_LOGIN', entity: 'User', entityId: admin1.id, userId: admin1.id, ipAddress: '192.168.1.100' },
    { action: 'ELECTION_CREATED', entity: 'Election', entityId: activeElection.id, userId: admin1.id, changes: `Created: ${activeElection.title}` },
    { action: 'CANDIDATE_REGISTERED', entity: 'Candidate', entityId: activeCandidates[0].id, userId: candidates[0].id, changes: 'Position: President' },
    { action: 'CANDIDATE_APPROVED', entity: 'Candidate', entityId: activeCandidates[0].id, userId: admin1.id, changes: 'Status: APPROVED' },
    { action: 'VOTE_CAST', entity: 'Vote', userId: voters[0].id, changes: 'Position: President' },
    { action: 'ELECTION_STARTED', entity: 'Election', entityId: activeElection.id, userId: admin1.id, changes: 'Status: ACTIVE' },
    { action: 'USER_REGISTERED', entity: 'User', entityId: voters[1].id, userId: voters[1].id, ipAddress: '192.168.1.102' },
    { action: 'PASSWORD_RESET', entity: 'User', entityId: voters[2].id, userId: voters[2].id, ipAddress: '192.168.1.105' },
  ];

  for (const log of auditActions) {
    await prisma.auditLog.create({
      data: {
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        userId: log.userId,
        changes: log.changes,
        ipAddress: log.ipAddress,
      },
    });
  }

  console.log('✅ Created 8 audit log entries');

  console.log('\n✅ Database seeded successfully with realistic sample data!');
  console.log('\n📊 Summary:');
  console.log('  • 2 Admin users');
  console.log('  • 20 Voters (15 have voted in active election)');
  console.log('  • 12 Candidates');
  console.log('  • 3 Elections (1 active, 1 completed, 1 upcoming)');
  console.log('  • 35 Total votes');
  console.log('  • 3 Candidate Q&A entries');
  console.log('  • 8 Audit logs');
  
  console.log('\n📋 Sample Credentials (all passwords: password123):');
  console.log('Admin: admin@hospital.com / admin123');
  console.log('Admin: elections.admin@hospital.com / admin123');
  console.log('Voters: voter1@hospital.com through voter20@hospital.com');
  console.log('Candidates: candidate1@hospital.com through candidate12@hospital.com');
  console.log('\n💡 Key Users:');
  console.log('  • voter1@hospital.com (Dr. John Doe) - Has voted');
  console.log('  • voter16@hospital.com (Dr. Rachel Lewis) - Has NOT voted');
  console.log('  • candidate1@hospital.com (Dr. Alice Johnson) - President candidate with Q&A');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
