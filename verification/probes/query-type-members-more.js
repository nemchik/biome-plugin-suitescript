/**
 * Which other members does `query.Type` have under more permissions?
 * query-type-members found 23 names under 13 transaction permissions that
 * `noInvalidEnumMember` still reports, so the members depend on the role and
 * one role does not show them all. This declares the other transaction types'
 * permissions, and those of the common entities and items.
 *
 * It returns every member whose value is not a custom object's script id (those
 * hold an underscore, a standard record type's does not) and only counts the
 * others. It runs no query. A feature the account has not enabled can still
 * hide a member.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidEnumMember
 * @permission LIST_ACCOUNT VIEW
 * @permission LIST_CASE VIEW
 * @permission LIST_CONTACT VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_EMPLOYEE VIEW
 * @permission LIST_INBOUNDSHIPMENT VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_PARTNER VIEW
 * @permission LIST_VENDOR VIEW
 * @permission TRAN_BINTRNFR VIEW
 * @permission TRAN_BINWKSHT VIEW
 * @permission TRAN_BLANKORD VIEW
 * @permission TRAN_BUILD VIEW
 * @permission TRAN_CARDCHRG VIEW
 * @permission TRAN_CARDRFND VIEW
 * @permission TRAN_CASHRFND VIEW
 * @permission TRAN_CHECK VIEW
 * @permission TRAN_CUSTCHRG VIEW
 * @permission TRAN_CUSTDEP VIEW
 * @permission TRAN_CUSTRFND VIEW
 * @permission TRAN_DEPAPPL VIEW
 * @permission TRAN_DEPOSIT VIEW
 * @permission TRAN_EXPREPT VIEW
 * @permission TRAN_FIND VIEW
 * @permission TRAN_FXREVAL VIEW
 * @permission TRAN_INVADJST VIEW
 * @permission TRAN_INVCOUNT VIEW
 * @permission TRAN_INVDISTR VIEW
 * @permission TRAN_INVTRNFR VIEW
 * @permission TRAN_INVWKSHT VIEW
 * @permission TRAN_OPPRTNTY VIEW
 * @permission TRAN_OWNTRNSF VIEW
 * @permission TRAN_PURCHCON VIEW
 * @permission TRAN_STATCHNG VIEW
 * @permission TRAN_TRANSFER VIEW
 * @permission TRAN_TRNFRORD VIEW
 * @permission TRAN_UNBUILD VIEW
 * @permission TRAN_VENDAUTH VIEW
 * @permission TRAN_VENDCRED VIEW
 * @permission TRAN_VENDPYMT VIEW
 * @permission TRAN_VPREP VIEW
 * @permission TRAN_VPREPAPP VIEW
 * @permission TRAN_WORKORD VIEW
 */
define(["N/query"], (query) => ({
  run() {
    const members = {};
    let custom = 0;
    const names = Object.keys(query.Type).sort();
    for (const name of names) {
      const value = String(query.Type[name]);
      if (value.includes("_")) custom += 1;
      else members[name] = value;
    }
    return { count: names.length, customNotPrinted: custom, members };
  },
}));
