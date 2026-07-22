import { sql } from "drizzle-orm";
import { db, c } from "@/lib/db";
import { accountTable, contributionTable, contributionAccountTable, chatTable, discussTable, resourceTable } from "@/lib/db/schema";

await db.run(sql`
CREATE TRIGGER trg_account_update
AFTER UPDATE OF ${c(accountTable.id)} ON ${accountTable}
FOR EACH ROW
WHEN NEW.${c(accountTable.id)} != OLD.${c(accountTable.id)}
BEGIN
    UPDATE ${contributionAccountTable}
    SET ${c(contributionAccountTable.account)} = NEW.${c(accountTable.id)}
    WHERE ${contributionAccountTable.account} = OLD.${c(accountTable.id)};
    UPDATE ${chatTable}
    SET ${c(chatTable.sender)} = NEW.${c(accountTable.id)}
    WHERE ${chatTable.sender} = OLD.${c(accountTable.id)};
    UPDATE ${chatTable}
    SET ${c(chatTable.receiver)} = NEW.${c(accountTable.id)}
    WHERE ${chatTable.receiver} = OLD.${c(accountTable.id)};
    UPDATE ${discussTable}
    SET ${c(discussTable.owner)} = NEW.${c(accountTable.id)}
    WHERE ${discussTable.owner} = OLD.${c(accountTable.id)};
    UPDATE ${resourceTable}
    SET ${c(resourceTable.author)} = NEW.${c(accountTable.id)}
    WHERE ${resourceTable.author} = OLD.${c(accountTable.id)};
END;
`);

await db.run(sql`
CREATE TRIGGER trg_contribution_update
AFTER UPDATE OF ${c(contributionTable.score)} ON ${contributionTable}
FOR EACH ROW
WHEN NEW.${c(contributionTable.score)} != OLD.${c(contributionTable.score)}
BEGIN
    UPDATE ${accountTable}
    SET ${c(accountTable.score)} = ${c(accountTable.score)} + (NEW.${c(contributionTable.score)} - OLD.${c(contributionTable.score)}) * (
        SELECT COUNT(*) FROM ${contributionAccountTable}
        WHERE ${contributionAccountTable.account} = ${accountTable.id}
        AND ${contributionAccountTable.contribution} = OLD.${c(contributionTable.id)}
    )
    WHERE ${accountTable.id} IN (
        SELECT DISTINCT ${contributionAccountTable.account} FROM ${contributionAccountTable} 
        WHERE ${contributionAccountTable.contribution} = OLD.${c(contributionTable.id)}
    );
END;
`);

await db.run(sql`
CREATE TRIGGER trg_contribution_delete
BEFORE DELETE ON ${contributionTable}
FOR EACH ROW
BEGIN
    DELETE FROM ${contributionAccountTable} 
    WHERE ${contributionAccountTable.contribution} = OLD.${c(contributionTable.id)};
END;
`);

await db.run(sql`
CREATE TRIGGER trg_contribution_account_insert
AFTER INSERT ON ${contributionAccountTable}
FOR EACH ROW
BEGIN
    UPDATE ${accountTable}
    SET ${c(accountTable.score)} = ${c(accountTable.score)} + (
        SELECT ${contributionTable.score} FROM ${contributionTable}
        WHERE NEW.${c(contributionAccountTable.contribution)} = ${contributionTable.id}
    )
    WHERE ${accountTable.id} = NEW.${c(contributionAccountTable.account)};
END;
`);

await db.run(sql`
CREATE TRIGGER trg_contribution_account_delete
BEFORE DELETE ON ${contributionAccountTable}
FOR EACH ROW
BEGIN
    UPDATE ${accountTable}
    SET ${c(accountTable.score)} = ${c(accountTable.score)} - (
    SELECT ${contributionTable.score} FROM ${contributionTable}
        WHERE OLD.${c(contributionAccountTable.contribution)} = ${contributionTable.id}
    )
    WHERE ${accountTable.id} = OLD.${c(contributionAccountTable.account)};
END;
`);

await db.run(sql`
CREATE TRIGGER trg_resource_update
BEFORE UPDATE ON ${resourceTable}
FOR EACH ROW
BEGIN
    UPDATE ${accountTable}
    SET ${c(accountTable.score)} = ${c(accountTable.score)} - OLD.${c(resourceTable.score)} + NEW.${c(resourceTable.score)}
    WHERE ${accountTable.id} = OLD.${c(resourceTable.author)};
END;
`);

await db.run(sql`
CREATE TRIGGER trg_resource_delete
BEFORE DELETE ON ${resourceTable}
FOR EACH ROW
BEGIN
    UPDATE ${accountTable}
    SET ${c(accountTable.score)} = ${c(accountTable.score)} - OLD.${c(resourceTable.score)}
    WHERE ${accountTable.id} = OLD.${c(resourceTable.author)};
END;
`);
