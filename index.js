async function getAllJournalPages() {
    const pages = await logseq.Editor.getAllPages()
    return pages.filter(page => page["journal?"] === true)
}

async function trimJournals() {
    // First trim any empty blocks in all journal pages
    (await getAllJournalPages()).forEach(async (page) => {
      const blocks = await logseq.Editor.getPageBlocksTree(page.uuid)
      blocks.forEach(async block => {
        if (!block.content || block.content.trim() === '') {
          console.log(`Deleting empty block in page ${page.name}: ${block.uuid}`)
          await logseq.Editor.removeBlock(block.uuid)
        }
      })
    });

    // Then delete any journal pages that are now empty
    (await getAllJournalPages()).forEach(async (page) => {
      logseq.Editor.getPageBlocksTree(page.name).then(async (blocks) => {
        if (blocks.length === 0) {
          console.log(`Deleting empty journal page: ${page.name}`)
          await logseq.Editor.deletePage(page.name)
        }
      })
    });
}

function main () {
  trimJournals()
}

// bootstrap
logseq.ready(main).catch(console.error)
