/* eslint-disable camelcase */
/* eslint-disable import/prefer-default-export */
import * as express from "express"

import { updateApplicationWithSideEffects } from "../lib/transactions"
import * as applicationService from "../services/application.service"
import * as permissionService from "../services/permission.service"

export const getAllApplications = async (req: any, res: express.Response) => {
    try {
        const { idir_user_guid } = req.kauth.grant.access_token.content
        if (idir_user_guid === undefined) {
            return res.status(401).send("Not Authorized")
        }
        const hasPermission = await permissionService.hasPermission(idir_user_guid)
        if (!hasPermission) {
            return res.status(403).send("Forbidden")
        }
        const filter = req.query.filter ? JSON.parse(req.query.filter) : {}
        const sort: string[] = req.query.sort ? JSON.parse(req.query.sort) : []
        const sortFields = sort?.length > 0 ? sort[0].split(",") : []
        const sortOrder = sort?.length > 1 ? sort[1] : ""
        const page = req.query.page ?? 1
        const perPage = req.query.perPage ?? 1
        const applications = await applicationService.getAllApplications(
            Number(perPage),
            Number(page),
            filter,
            sortFields,
            sortOrder
        )

        // TODO: synchronize DB with CHEFS forms as necessary.

        res.set({
            "Access-Control-Expose-Headers": "Content-Range",
            "Content-Range": `0 - ${applications.pagination.to} / ${applications.pagination.total}`
        })
        return res.status(200).send(applications.data)
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Internal Server Error")
    }
}

export const getApplicationCounts = async (req: any, res: express.Response) => {
    try {
        const { idir_user_guid } = req.kauth.grant.access_token.content
        if (idir_user_guid === undefined) {
            return res.status(401).send("Not Authorized")
        }
        const hasPermission = await permissionService.hasPermission(idir_user_guid)
        if (!hasPermission) {
            return res.status(403).send("Forbidden")
        }
        const filter = req.query.filter ? JSON.parse(req.query.filter) : {}
        const applicationCounts = await applicationService.getApplicationCounts(filter.catchmentno)
        return res.status(200).send(applicationCounts)
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Internal Server Error")
    }
}

export const getOneApplication = async (req: any, res: express.Response) => {
    try {
        const { idir_user_guid } = req.kauth.grant.access_token.content
        if (idir_user_guid === undefined) {
            return res.status(401).send("Not Authorized")
        }
        const hasPermission = await permissionService.hasPermission(idir_user_guid)
        if (!hasPermission) {
            return res.status(403).send("Forbidden")
        }
        const { id } = req.params
        const application = await applicationService.getApplicationByID(id)
        if (!application) {
            return res.status(404).send("Not Found")
        }
        return res.status(200).send(application)
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Internal Server Error")
    }
}

export const updateApplication = async (req: any, res: express.Response) => {
    try {
        const { idir_user_guid } = req.kauth.grant.access_token.content
        if (idir_user_guid === undefined) {
            return res.status(401).send("Not Authorized")
        }
        const hasPermission = await permissionService.hasPermission(idir_user_guid)
        if (!hasPermission) {
            return res.status(403).send("Forbidden")
        }
        const { id } = req.params
        const application = await applicationService.getApplicationByID(id)
        if (!application) {
            return res.status(404).send("Not Found")
        }
        await updateApplicationWithSideEffects(application, idir_user_guid, req.body)
        return res.status(200).send({ id })
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Internal Server Error")
    }
}

export const deleteApplication = async (req: any, res: express.Response) => {
    try {
        const { idir_user_guid } = req.kauth.grant.access_token.content
        if (idir_user_guid === undefined) {
            return res.status(401).send("Not Authorized")
        }
        const hasPermission = await permissionService.hasPermission(idir_user_guid)
        if (!hasPermission) {
            return res.status(403).send("Forbidden")
        }
        const { id } = req.params
        const application = await applicationService.getApplicationByID(id)
        if (!application) {
            return res.status(404).send("Not Found")
        }
        const numDeleted = await applicationService.deleteApplication(id)
        if (numDeleted === 1) {
            // TODO: delete CHEFS form.
        } else {
            throw new Error("Delete failed")
        }
        return res.status(200).send({ id })
    } catch (e: unknown) {
        console.log(e)
        return res.status(500).send("Internal Server Error")
    }
}
