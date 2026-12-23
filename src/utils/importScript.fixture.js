export const importerFixture = `package scripts
class ImportNPIPages {
    def CSVHeader = [:]
    def COMPONENT_MAPPING = [:]
    void initialize(Session session) {
    }
    def process(documentType) {
        switch (documentType) {
            case "rich-text":
                break
            default:
                log.info("Unsupported document type")
        }
    }
    /**
     * Saves a ContentNode as a document:
     */
    private String saveDocument(ContentNode contentNode, String docType, String docPath) {}
}`;
