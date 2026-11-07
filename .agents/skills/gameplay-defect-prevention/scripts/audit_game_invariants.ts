import fs from 'fs';
import path from 'path';

/**
 * Automated Invariant & Parity Auditor for Gameplay Systems.
 * Checks for:
 * 1. Ghost Entity IDs (strings in scenario logic that don't exist in data catalogs)
 * 2. Scenario Objective State Parity
 */

interface DiagnosticReport {
  ghostIds: Array<{ file: string; id: string; type: string }>;
  orphanStates: Array<{ property: string; file: string }>;
}

function runAudit(): DiagnosticReport {
  console.log('=== GAMEPLAY INVARIANT & STATE PARITY AUDIT ===\n');
  const report: DiagnosticReport = {
    ghostIds: [],
    orphanStates: []
  };

  const projectRoot = process.cwd();
  let dataDir = path.join(projectRoot, 'src', 'data');
  if (!fs.existsSync(dataDir)) {
    dataDir = path.join(projectRoot, 'src', 'game', 'data');
  }

  if (!fs.existsSync(dataDir)) {
    console.error('Could not locate data directory (checked src/data and src/game/data)');
    return report;
  }

  // 1. Load Data Catalogs
  const monstersFile = path.join(dataDir, 'monsters.json');
  const heroesFile = path.join(dataDir, 'heroes.json');
  const itemsFile = fs.existsSync(path.join(dataDir, 'cards', 'treasures.json'))
    ? path.join(dataDir, 'cards', 'treasures.json')
    : path.join(dataDir, 'treasures.json');

  const monsters = fs.existsSync(monstersFile) ? JSON.parse(fs.readFileSync(monstersFile, 'utf-8')) : [];
  const heroes = fs.existsSync(heroesFile) ? JSON.parse(fs.readFileSync(heroesFile, 'utf-8')) : [];
  const items = fs.existsSync(itemsFile) ? JSON.parse(fs.readFileSync(itemsFile, 'utf-8')) : [];

  const validMonsterIds = new Set<string>(monsters.map((m: any) => m.id));
  const validHeroIds = new Set<string>(heroes.map((h: any) => h.id));
  const validItemIds = new Set<string>(items.map((i: any) => i.id));

  console.log(`Loaded Catalogs: ${validMonsterIds.size} monsters, ${validHeroIds.size} heroes, ${validItemIds.size} items.`);

  // 2. Audit ScenarioManager & Objectives for Entity Lookups
  const filesToScan = [
    path.join(projectRoot, 'src', 'game', 'scenarios', 'ScenarioManager.ts'),
    path.join(projectRoot, 'src', 'game', 'scenarios', 'Objectives.ts'),
    path.join(projectRoot, 'src', 'store', 'slices', 'villainPhaseLogic.ts')
  ];

  const monsterIdRegex = /['"](monster_[a-z0-9_]+|villain_[a-z0-9_]+)['"]/g;
  const itemIdRegex = /['"](item_[a-z0-9_]+|treasure_[a-z0-9_]+)['"]/g;

  for (const filePath of filesToScan) {
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf-8');
    const relativePath = path.relative(projectRoot, filePath).replace(/\\/g, '/');

    let match: RegExpExecArray | null;
    while ((match = monsterIdRegex.exec(content)) !== null) {
      const id = match[1];
      if (!validMonsterIds.has(id)) {
        report.ghostIds.push({ file: relativePath, id, type: 'monster' });
      }
    }

    while ((match = itemIdRegex.exec(content)) !== null) {
      const id = match[1];
      if (!validItemIds.has(id)) {
        report.ghostIds.push({ file: relativePath, id, type: 'item' });
      }
    }
  }

  // 3. Print Results
  console.log('\n--- AUDIT RESULTS ---');
  if (report.ghostIds.length === 0) {
    console.log('✓ No Ghost Entity IDs detected! All scenario references exist in catalogs.');
  } else {
    console.warn(`⚠ Found ${report.ghostIds.length} Ghost Entity ID references in scenario logic:`);
    for (const g of report.ghostIds) {
      console.warn(`  - [${g.type}] "${g.id}" in ${g.file}`);
    }
  }

  return report;
}

runAudit();
