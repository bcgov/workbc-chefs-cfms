/* eslint-disable import/prefer-default-export */
import * as express from "express"
import * as permissionService from "../services/permission.service"

export const getPermission = async (req: any, res: express.Response) => {
    try {
        let guid
        let isIDIR = false
        if (
            req.kauth.grant.access_token.content.identity_provider === "bceid" ||
            req.kauth.grant.access_token.content.identity_provider === "bceidboth"
        ) {
            return res.status(403).send("Access denied")
        }
        if (req.kauth.grant.access_token.content.identity_provider === "idir") {
            guid = req.kauth.grant.access_token.content.idir_user_guid
            isIDIR = true
        }
        if (!guid || !isIDIR) {
            return res.status(403).send("Access denied")
        }

        let permissionResponse = await permissionService.getPermissions(guid, isIDIR)
        if (!permissionResponse) {
            return res.status(500).send("Server Error")
        }
        permissionResponse = permissionResponse.filter(
            (item: any) => item.Application === "OES" && item.Role === "CEP App"
        )
        return res.status(200).send({
            permissions: permissionResponse,
            access: permissionResponse.length > 0,
            provider: "IDIR"
        })
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Server Error")
    }
}
