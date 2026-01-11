function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getAllJournalPages() {
    const pages = await logseq.Editor.getAllPages()
    return pages.filter(page => page["journal?"] === true)
}

async function trimJournals() {
    console.log(`AutoTrim: Trimming empty journal entries`);

    // First trim any empty blocks in all journal pages
    (await getAllJournalPages()).forEach(async (page) => {
      const blocks = await logseq.Editor.getPageBlocksTree(page.uuid)
      blocks.forEach(async block => {
        if (!block.content || block.content.trim() === '') {
          console.log(`AutoTrim: Deleting empty block in page ${page.name}: ${block.uuid}`)
          await logseq.Editor.removeBlock(block.uuid)
        }
      })
    });

    // Then delete any journal pages that are now empty
    (await getAllJournalPages()).forEach(async (page) => {
      logseq.Editor.getPageBlocksTree(page.name).then(async (blocks) => {
        if (blocks.length === 0) {
          console.log(`AutoTrim: Deleting empty journal page: ${page.name}`)
          await logseq.Editor.deletePage(page.name)
        }
      })
    });
}

async function runDailyTask(fun) {
  while (true) {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setHours(24, 0, 0, 0); // Next midnight
    const delta = tomorrow.getTime() - now.getTime();
    console.log(`AutoTrim: Sleeping for ${delta / 1000} seconds until midnight`);
    await sleep(delta);

    try {
      await fun();
      console.log('AutoTrim: Midnight task executed');
    } catch (err) {
      console.error('AutoTrim: Error during midnight task', err);
    }
  }
}

logseq.ready(() => {
  console.log('AutoTrim: Plugin loaded');
  trimJournals();
  runDailyTask(trimJournals);
}).catch(console.error)
