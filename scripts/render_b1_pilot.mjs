import { execSync } from 'child_process';

const targetClass = process.argv[2] || 'all';

console.log(`🎬 [2026-11-17] Starting production render run (Target: ${targetClass})...`);

if (targetClass === 'B1_01' || targetClass === 'all') {
  console.log('\n--- Rendering B1_01: Complex Numbers ---');
  execSync('npx tsx src/lectures-cli.ts --enqueue-authored --module=B1 --class=1 --force', { stdio: 'inherit' });
}

if (targetClass === 'B1_02' || targetClass === 'all') {
  console.log('\n--- Rendering B1_02: Vectors, Inner Products & Orthogonality ---');
  execSync('npx tsx src/lectures-cli.ts --enqueue-authored --module=B1 --class=2 --force', { stdio: 'inherit' });
}

console.log('\n🎉 Pilot rendering completed with today\'s logs!');
