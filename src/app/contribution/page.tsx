import { getContributionRecordAll } from "@/lib/db";
import ContributionListDisplay from "@/components/interactive/ContributionListDisplay";

export const dynamic = "force-static";

export default async function ContributionPage() {
    const contributionRecordAll = await getContributionRecordAll();

    return (
        <ContributionListDisplay contributionRecordAll={contributionRecordAll} />
    );
}
