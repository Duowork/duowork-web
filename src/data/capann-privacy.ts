import type { LegalPageContent } from "./legal";

/**
 * Capann's privacy policy, recreated from https://capann.duowork.tech/privacy on
 * 28 November 2026 so it also lives on the main domain. The wording is the
 * original's, word for word: change it there first, then here, and keep the
 * date line in step. Capann is Duowork's browser extension.
 */
export const CAPANN_PRIVACY: LegalPageContent = {
  path: "/capann-privacy-policy",
  metaTitle: "Capann Privacy Policy | Duowork",
  metaDescription:
    "How Capann, Duowork's browser extension for visual communication, handles webpage content, annotations, screenshots, recordings and shared links.",
  title: "Capann Privacy Policy",
  updated: "28 October 2026",
  dateLine: "Effective October 28, 2026 · Updated October 28, 2026",
  numbered: false,
  intro: [
    "Capann is a browser extension developed by Duowork that helps people communicate visually on webpages through drawing, pointing, highlighting, screenshots, and screen recordings.",
    "This Privacy Policy explains what information Capann processes, how it is used and stored, when it is shared, and how users can exercise control over their information.",
  ],
  sections: [
    {
      id: "information-we-handle",
      heading: "Information we handle",
      blocks: [
        { subheading: "Webpage content" },
        "When you activate Capann on a webpage, the extension accesses the active tab as necessary to provide annotation and capture features you initiate.",
        { subheading: "Annotations and feedback" },
        "Capann processes drawings, highlights, pointers, and explanatory annotations you create to provide its visual communication features. Your annotations may contain information visible on the webpage you choose to mark up.",
        { subheading: "Screenshots and recordings" },
        "When you initiate a screenshot or recording, Capann processes the captured content in your browser. Depending on the feature used, recordings may include browser-tab content, camera video, and audio.",
        "Captured content may contain personal or confidential information visible or audible during the session. You should review sensitive content before sharing it.",
        { subheading: "Shared content" },
        "If you choose to generate a shareable link, the associated content is transmitted to Capann’s sharing service and stored using Cloudflare R2 so that it can be accessed through the link.",
        "Capann intends to make shared content available for seven days. Automatic deletion after that period is planned but not yet implemented, so shared content may remain accessible through its link until the retention mechanism is in place.",
        "Anyone with access to a shareable link may be able to view its associated content. Do not share sensitive information unless you are comfortable with the people who may access it.",
        { subheading: "Extension settings" },
        "Capann may store settings and other limited information necessary to maintain extension preferences and feature functionality.",
        { subheading: "Account and purchase information" },
        "As account and paid-feature functionality is introduced, Capann may process information such as your name, email address, purchase reference, transaction status, and subscription or entitlement details, where applicable.",
        "Payments are handled by Bachs Technologies Limited. Payment information is processed as necessary to complete transactions and verify purchases. Capann does not require payment card details for its annotation features.",
      ],
    },
    {
      id: "how-we-use-information",
      heading: "How we use information",
      blocks: [
        "Capann uses information to:",
        {
          list: [
            "Provide drawing, highlighting, pointing, and annotation tools.",
            "Capture screenshots and recordings when you initiate those actions.",
            "Generate and deliver shareable links when you request them.",
            "Store shared content so it can be accessed through shareable links.",
            "Verify purchases and provide access to paid features.",
            "Maintain extension settings and essential functionality.",
            "Protect the service and investigate technical or security issues where necessary.",
          ],
        },
        "Capann does not use webpage content, screenshots, recordings, or annotations for unrelated purposes.",
      ],
    },
    {
      id: "data-processing-storage-transmission",
      heading: "Data processing, storage, and transmission",
      blocks: [
        "Capann processes annotations and captures in the browser when users use those features.",
        "When users choose to create a shareable link, the selected content is uploaded to Capann’s sharing service and stored using Cloudflare R2. The uploaded content may contain webpage information, annotations, screenshots, screen recordings, camera video, or audio, depending on what the user chooses to capture.",
        "Shared content is accessible to people who obtain the corresponding shareable link. Users should avoid sharing sensitive information unless they are comfortable with the potential recipients accessing it.",
        "Capann intends to implement automatic deletion of shared content after seven days. Until this functionality is implemented and verified, users should not rely on seven-day deletion as a guaranteed retention limit. The availability of shared content and its deletion will depend on the sharing service’s implemented retention controls.",
        "Files downloaded to a user’s device are separate from cloud-hosted copies and are not automatically deleted when a shareable link expires.",
      ],
    },
    {
      id: "third-party-service-providers-and-analytics",
      heading: "Third-party service providers and analytics",
      blocks: [
        "Duowork does not sell users’ personal information.",
        "Capann does not currently use analytics services to track users’ activity.",
        "Capann uses Cloudflare R2 to store content users choose to share through generated links. Consequently, selected screenshots and recordings are transmitted to Cloudflare’s storage infrastructure for this purpose.",
        "Payment processing is handled by Bachs Technologies Limited where applicable. Information necessary to process or verify purchases may be shared with that provider.",
        "These service providers may process information as necessary to deliver their respective services. Their handling of information is subject to their applicable terms and privacy policies.",
        "Information may also be disclosed where necessary to comply with applicable legal obligations or respond to valid legal requests.",
      ],
    },
    {
      id: "browser-permissions",
      heading: "Browser permissions",
      blocks: [
        "Capann requests permissions necessary to provide its functionality. Depending on the installed version, these may include:",
        {
          list: [
            "Active tab access: to annotate or capture the webpage you choose.",
            "Storage: to maintain necessary settings or extension state.",
            "Downloads: to save screenshots, recordings, or other files you request.",
            "Tab capture: to capture browser-tab content for recording or related features.",
            "Camera and microphone access: where recording functionality uses camera or audio input and the relevant permissions have been granted.",
            "Audio capture: to include audio in a user-initiated recording when audio capture is supported and enabled.",
          ],
        },
        "Capann uses these capabilities to provide its stated features. Recording and capture actions are initiated by the user.",
        "Capann captures audio as part of a user-initiated recording when audio capture is supported and enabled. This allows users to explain their walkthroughs verbally and create more useful visual demonstrations. Audio capture is limited to the recording functionality and is not used for unrelated monitoring.",
      ],
    },
    {
      id: "retention-and-deletion",
      heading: "Data retention and deletion",
      blocks: [
        "Capann intends to implement automatic deletion of shared content after seven days. Until that mechanism is implemented and verified, shared content may remain accessible through its shareable link, and users should not rely on seven-day deletion as a guaranteed retention limit.",
        "Users may also delete shared content earlier where the extension provides that capability.",
        "Files downloaded to your device are not automatically deleted when a shareable link expires. Copies saved or downloaded by recipients may also remain outside Capann’s control.",
        "Account and purchase records, when implemented, may be retained for as long as necessary to provide the service, verify transactions, address disputes, comply with legal obligations, or meet legitimate recordkeeping requirements.",
        "This policy will be updated when the seven-day retention mechanism is implemented, to describe the retention period and what happens to expired content.",
        "For privacy questions or requests concerning information handled by Duowork, contact the address provided below.",
      ],
    },
    {
      id: "security",
      heading: "Security",
      blocks: [
        "Duowork takes reasonable measures to protect information handled by Capann against unauthorized access, disclosure, alteration, or destruction.",
        "No software, storage system, or transmission method can be guaranteed to be completely secure.",
        "Users should avoid sharing confidential information through links unless they understand who may access the content.",
      ],
    },
    {
      id: "childrens-privacy",
      heading: "Children’s privacy",
      blocks: [
        "Capann is a general-purpose productivity tool and is not specifically designed to collect personal information from children.",
        "If you believe a child has provided personal information to Duowork through a service associated with Capann, contact us so the matter can be reviewed.",
      ],
    },
    {
      id: "changes",
      heading: "Changes to this policy",
      blocks: [
        "This Privacy Policy may be updated when Capann’s features, data practices, or legal obligations change.",
        "The latest version will be published at this URL, with the effective or updated date shown at the top.",
      ],
    },
    {
      id: "contact",
      heading: "Contact us",
      blocks: [
        "For privacy questions, requests, or concerns about Capann, contact:",
        {
          details: [
            ["Developer", "Duowork"],
            ["Website", "duowork.tech"],
            ["Privacy contact", "reach@duowork.tech"],
          ],
        },
        "Questions about how Capann handles your information? Email reach@duowork.tech",
      ],
    },
  ],
};
