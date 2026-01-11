function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getAllJournalPages() {
    const pages = await logseq.Editor.getAllPages()
    return pages.filter(page => page["journal?"] === true)
}

async function recursivelyTrimBlocks(blocks) {
  let allBlocksTrimmed = true;
  for (const block of blocks) {
    const childrenTrimmed = !block.children?.length || await recursivelyTrimBlocks(block.children);
    if (childrenTrimmed && !block.content?.trim()) {
        console.log(`AutoTrim: Deleting empty block: ${block.uuid}`);
        await logseq.Editor.removeBlock(block.uuid);
    } else {
        allBlocksTrimmed = false;
    }
  }
  return allBlocksTrimmed;
}

async function trimJournals() {
    console.log(`AutoTrim: Trimming empty journal entries`);
    const journalPages = await getAllJournalPages();
    await Promise.all(journalPages.map(async (page) => {
      try {
        const allBlocksTrimmed = await recursivelyTrimBlocks(await logseq.Editor.getPageBlocksTree(page.name));
        if (allBlocksTrimmed) {
          console.log(`AutoTrim: Deleting empty journal page: ${page.name}`);
          await logseq.Editor.deletePage(page.name);
        }
      } catch (err) {
        console.error(`AutoTrim: Error processing page ${page.name}`, err);
      }
    }));
}

let gStopScheduler = false;

async function runDailyTask(func) {
  while (!gStopScheduler) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setHours(25, 0, 0, 0);
    const delta = tomorrow.getTime() - now.getTime();
    console.log(`AutoTrim: Sleeping until ${tomorrow.toLocaleString()} (${delta / 1000}s) for next task`);
    await sleep(delta);

    if (gStopScheduler) {
      console.debug('AutoTrim: Scheduler stopped');
      break;
    }

    try {
      await func();
      console.log('AutoTrim: Daily task executed');
    } catch (err) {
      console.error('AutoTrim: Error during daily task', err);
    }
  }
}

logseq.ready(async () => {
  console.log('AutoTrim: Plugin loaded');
  await trimJournals();
  await runDailyTask(trimJournals);
}).catch(console.error)

logseq.beforeunload(async () => {
  console.log('AutoTrim: Plugin unloading, stopping scheduler');
  gStopScheduler = true;
});