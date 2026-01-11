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

async function runDailyTask(func) {
  while (true) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setHours(24, 0, 0, 0); // Next midnight
    const delta = tomorrow.getTime() - now.getTime();
    console.log(`AutoTrim: Sleeping for ${delta / 1000} seconds until midnight`);
    await sleep(delta);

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
