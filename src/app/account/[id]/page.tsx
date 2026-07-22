import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAccountById, getContributionRecordByAccount } from "@/lib/db";
import AccountDisplay from "@/components/AccountDisplay";
import { ModifyEntrance, LogoutEntrance } from "@/components/dynamic/account";
import { ModifyAccount, ResetPassword, ChangePassword } from "@/components/popover/account";
import {
    ModifyRecordEntrance as ModifyContributionRecordEntrance,
    CreateEntrance as CreateContributionRecordEntrance,
    PageEntrance as ContributionPageEntrance,
    Display as DisplayContributionRecord
} from "@/components/dynamic/contribution";
import { DeleteRecord as DeleteContributionRecord, CreateRecord as CreateContributionRecord } from "@/components/popover/contribution";
import { Pen, Plus, Trashcan, Recycle, Chain } from "@/components/Icons";

export const dynamic = "force-static";
export async function generateStaticParams() {
    return [];
}
export const dynamicParams = true;

export async function generateMetadata(props: PageProps<"/account/[id]">): Promise<Metadata> {
    const { id: requestAccountId } = await props.params;
    const requestAccount = await getAccountById(requestAccountId);
    if (!requestAccount) {
        return {
            title: "用户不存在"
        };
    }
    return {
        title: `${requestAccount.name} - 个人中心`
    };
}

export default async function AccountViewPage(props: PageProps<"/account/[id]">) {
    const { id: requestAccountId } = await props.params;

    const requestAccount = await getAccountById(requestAccountId);
    if (!requestAccount) notFound();

    const contributionRecordList = await getContributionRecordByAccount(requestAccountId);

    return (
        <div className="p-5">
            <div className="my-1">
                <div className="text-xl">
                    <AccountDisplay id={requestAccount.id} link={false} tooltip={false} />
                </div>
                <div className="text-[#505050] text-[0.875em]">
                    {requestAccount.slogan}
                </div>
                <div>
                    <ModifyEntrance id={requestAccount.id} label="重置密码" actionKey="modifyAccount-resetPassword" Action={ResetPassword} icon={<Recycle />} showAdmin={true} showAuthorized={false} />
                    <ModifyEntrance id={requestAccount.id} label="修改密码" actionKey="modifyAccount-changePassword" Action={ChangePassword} icon={<Pen />} showAdmin={false} showAuthorized={true} />
                </div>
            </div>
            <hr />
            <div className="my-1 w-50">
                <div className="text-lg font-bold mb-1">
                    用户信息
                    <ModifyEntrance id={requestAccount.id} label="编辑用户信息" actionKey="modifyAccount" Action={ModifyAccount} icon={<Pen />} showAdmin={true} showAuthorized={true} />
                </div>
                <div className="flex flex-row justify-between">
                    <div className="font-semibold">ID</div>
                    <div>{requestAccount.id}</div>
                </div>
                <div className="flex flex-row justify-between">
                    <div className="font-semibold">类型</div>
                    <div>
                        {requestAccount.banned ? "封禁用户" : (requestAccount.system ? "系统用户" : (requestAccount.admin ? "管理员" : "普通用户"))}
                    </div>
                </div>
                <div className="flex flex-row justify-between">
                    <div className="font-semibold">zhua 值</div>
                    <div>{requestAccount.score}</div>
                </div>
            </div>
            <hr />
            <div className="my-1">
                <div className="text-lg font-bold mb-1">班级贡献<ContributionPageEntrance icon={<Chain />} label="贡献页面" showAdmin={true} /></div>
                <ul className="list-disc ml-5">
                    {(contributionRecordList) ? (contributionRecordList.length ? contributionRecordList.map((record) => {
                        return (
                            <li key={record.id}>
                                <DisplayContributionRecord id={record.contribution} />
                                <ModifyContributionRecordEntrance id={record.id} label="删除贡献记录" actionKey={`deleteContributionRecord-${record.id}`} Action={DeleteContributionRecord} icon={<Trashcan />} showAdmin={true} />
                            </li>
                        );
                    }) : <li>暂无贡献</li>) : <div className="text-red-500">Internal Server Error</div>}
                </ul>
                <CreateContributionRecordEntrance account={requestAccountId} label="添加贡献记录" actionKey="createContributionRecord" Action={CreateContributionRecord} icon={<Plus />} showAdmin={true} />
            </div>
            <hr />
            <LogoutEntrance id={requestAccountId} />
        </div>

    );
}