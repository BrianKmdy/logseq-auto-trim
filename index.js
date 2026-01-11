function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getAllJournalPages() {
    const pages = await logseq.Editor.getAllPages()
    return pages.filter(page => page["journal?"] === true)
}

async function trimJournals() {
    console.log(`AutoTrim: Trimming empty journal entries`);
    const journalPages = await getAllJournalPages();
    await Promise.all(journalPages.map(async (page) => {
      try {
          for (const block of (await logseq.Editor.getPageBlocksTree(page.name)).filter(block => !block.content?.trim())) {
            console.log(`AutoTrim: Deleting empty block in page ${page.name}: ${block.uuid}`);
            await logseq.Editor.removeBlock(block.uuid);
          }

        if ((await logseq.Editor.getPageBlocksTree(page.name)).length === 0) {
          console.log(`AutoTrim: Deleting empty journal page: ${page.name}`);
          await logseq.Editor.deletePage(page.name);
        }
      } catch (err) {
        console.error(`AutoTrim: Error processing page ${page.name}`, err);
      }
    }));
}

let stopScheduler = false;

async function runDailyTask(func) {
  while (!stopScheduler) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setHours(25, 0, 0, 0);
    const delta = tomorrow.getTime() - now.getTime();
    console.log(`AutoTrim: Sleeping until ${tomorrow.toLocaleString()} (${delta / 1000}s) for next task`);
    await sleep(delta);

    if (stopScheduler) {
      console.debug('AutoTrim: Scheduler stopped');
      break;
    }

    try {
      await func();
      console.log('AutoTrim: Midnight task executed');
    } catch (err) {
      console.error('AutoTrim: Error during midnight task', err);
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
  stopScheduler = true;
});