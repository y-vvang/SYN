"use client";

import { useContext } from "react";
import { SelectContributionRecord } from "@/lib/db/schema";
import { ContributionAllContext } from "@/components/context/contribution";
import { ModifyEntrance, ModifyRecordEntrance, CreateEntrance, Display } from "@/components/dynamic/contribution";
import { CreateRecord, DeleteRecord, Create, Edit, Delete } from "@/components/popover/contribution";
import AccountDisplay from "@/components/AccountDisplay";
import { Pen, Plus, Trashcan } from "@/components/Icons";

export default function ContributionListDisplay({ contributionRecordAll }: { contributionRecordAll: SelectContributionRecord[] | null }) {
    const [contributionAll] = useContext(ContributionAllContext);
    const contributionRecordList = contributionRecordAll;

    if (!contributionRecordList || !contributionAll) {
        return (
            <div className="text-red-500">Internal Server Error</div>
        );
    }
    
    const contributionRecordMap = new Map<number, [string, number][]>();
    contributionAll.forEach((contributionObject) => contributionRecordMap.set(contributionObject.id, []));
    contributionRecordList.forEach((record) => contributionRecordMap.get(record.contribution)!.push([record.account, record.id]));

    return (
        <div className="p-3 space-y-3">
            {Array.from(contributionRecordMap.entries()).map(([contribution, accountList]) => {
                return (
                    <div key={contribution}>
                        <div className="text-xl font-semibold">
                            <Display id={contribution} />
                            <ModifyEntrance id={contribution} label="编辑贡献" icon={<Pen />} showAdmin={true} actionKey={`editContribution-${contribution}`} Action={Edit} />
                            <CreateEntrance contribution={contribution} label="添加贡献记录" icon={<Plus />} showAdmin={true} actionKey={`createContributionRecord-${contribution}`} Action={CreateRecord} />
                            <ModifyRecordEntrance id={contribution} label="删除贡献" icon={<Trashcan />} showAdmin={true} actionKey={`deleteContribution-${contribution}`} Action={Delete} />
                        </div>
                        <ul className="list-disc ml-5">
                            {accountList.map(([account, recordId]) => {
                                return (
                                    <li key={recordId}>
                                        <AccountDisplay id={account} />
                                        <ModifyRecordEntrance id={recordId} label="删除贡献记录" icon={<Trashcan />} showAdmin={true} actionKey={`deleteContributionRecord-${recordId}`} Action={DeleteRecord} />
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                );
            })}
            <CreateEntrance label="添加贡献" icon={<Plus />} showAdmin={true} actionKey="createContribution" Action={Create} />
        </div>
    );
}
