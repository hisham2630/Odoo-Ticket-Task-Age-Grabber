I have an excel file (ignore first row as it used as header) which have ticket number at the column A
column A , might contians :
229692-CRM-135475
1646626-HD-284682
or even:
Ticket 1646626-HD-284682 - حسن هادي جبار سلطان - PPPOE: 96418311943
we need to extract the 229692-CRM-135475 or 1646626-HD-284682

first we have to fetch:
Request URL
https://odoo.halasat-ftth.iq/web/login
Request Method
GET
Status Code
200 OK
it will return csrf token from the html:
 </header>
                <main>
            <div class="oe_website_login_container">
            <form class="oe_login_form" role="form" method="post" onsubmit="this.action = &#39;/web/login&#39; + location.hash" action="/web/login">
                <input type="hidden" name="csrf_token" value="bed60e0424f5c6a49fc9a6c9b4270c5ead404dddo1796914069"/>
                <div class="form-group field-login">
                    <label for="login">Email</label>
                    <input type="text" placeholder="Email" name="login" id="login" required="required" autofocus="autofocus" autocapitalize="off" class="form-control "/>
                </div>

then we need to login via this api:
Request URL

https://odoo.halasat-ftth.iq/web/login
Request Method
POST
Status Code
303 See Other
payload: csrf_token=bed60e0424f5c6a49fc9a6c9b4270c5ead404dddo1796914069&login=ahmed.a.yawar%40gmail.com&password=K_%3En%29%5E%3AjEO%3C%26pVl&redirect=

then we have to pas the ticket number like 229692-CRM-135475 or 1646626-HD-284682 to:
Request URL
https://odoo.halasat-ftth.iq/web/dataset/search_read
Request Method
POST
Status Code
200 OK
payload:
{"id":46,"jsonrpc":"2.0","method":"call","params":{"model":"project.task","domain":["&",["stage_id","=",12],"&","&","&",["is_fsm","=",true],["display_project_id","!=",false],["available_tasks_domain","=",1],["name","ilike","1646347-HD-284871"]],"fields":["color","priority","stage_id","user_ids","partner_id","sequence","is_closed","partner_is_company","displayed_image_id","active","legend_blocked","legend_normal","legend_done","activity_ids","activity_state","rating_last_value","rating_ids","allow_subtasks","child_text","is_private","material_line_product_count","task_type","task_category","stages_closing_status","progress","remaining_hours","planned_hours","allow_timesheets","encode_uom_in_days","name","worksheet_template_id","project_id","commercial_partner_id","partner_city","email_from","tag_ids","display_timesheet_timer","timer_start","timer_pause","date_deadline","ticket_diagnosis_id","sas_user_parent_id","sas_user_district_id","sas_user_type_id","duration_as_string","activity_exception_decoration","activity_exception_icon","kanban_state","is_fsm","planned_date_begin","fsm_done"],"limit":80,"sort":"planned_date_begin ASC","context":{"lang":"en_US","tz":"Asia/Baghdad","uid":1247,"allowed_company_ids":[1],"fsm_mode":true,"show_address":true,"search_default_my_tasks":false,"search_default_planned_future":false,"search_default_planned_today":false,"fsm_task_kanban_whole_date":false,"search_default_groupby_planned_date_begin":false,"default_mode":"day","default_scale":"day","bin_size":true}}}

response if ticket is found:
{
    "jsonrpc": "2.0",
    "id": 46,
    "result": {
        "length": 1,
        "records": [
            {
                "id": 329562,
                "color": 0,
                "priority": "0",
                "stage_id": [
                    12,
                    "Done"
                ],
                "user_ids": [
                    1247
                ],
                "partner_id": [
                    128434,
                    "\u062d\u064a\u062f\u0631 \u0635\u0627\u0628\u0631 \u0635\u0627\u0644\u062d (96418316714)"
                ],
                "sequence": 10,
                "is_closed": true,
                "partner_is_company": false,
                "displayed_image_id": false,
                "active": true,
                "legend_blocked": "Blocked",
                "legend_normal": "In Progress",
                "legend_done": "Ready",
                "activity_ids": [],
                "activity_state": false,
                "rating_last_value": 0.0,
                "rating_ids": [],
                "allow_subtasks": false,
                "child_text": false,
                "is_private": false,
                "material_line_product_count": 0,
                "task_type": "non_service_based",
                "task_category": "fsm_task",
                "stages_closing_status": "{\"12\": \"1\",\"9\": \"0\",\"10\": \"0\",\"11\": \"0\",\"15\": \"0\"}",
                "progress": 0.0,
                "remaining_hours": 0.0,
                "planned_hours": 0.0,
                "allow_timesheets": true,
                "encode_uom_in_days": false,
                "name": "1646347-HD-284871",
                "worksheet_template_id": [
                    1,
                    "Default Worksheet"
                ],
                "project_id": [
                    2,
                    "Field Service"
                ],
                "commercial_partner_id": [
                    128434,
                    "\u062d\u064a\u062f\u0631 \u0635\u0627\u0628\u0631 \u0635\u0627\u0644\u062d (96418316714)"
                ],
                "partner_city": false,
                "email_from": false,
                "tag_ids": [],
                "display_timesheet_timer": true,
                "timer_start": false,
                "timer_pause": false,
                "date_deadline": false,
                "ticket_diagnosis_id": [
                    56,
                    "ONT Transfer"
                ],
                "sas_user_parent_id": [
                    83,
                    "OMC_Pst_Dis@504_505"
                ],
                "sas_user_district_id": [
                    86,
                    "504"
                ],
                "sas_user_type_id": [
                    1,
                    "Home"
                ],
                "duration_as_string": "0d 0h 12m",
                "activity_exception_decoration": false,
                "activity_exception_icon": false,
                "kanban_state": "normal",
                "is_fsm": true,
                "planned_date_begin": false,
                "fsm_done": true
            }
        ]
    }
}
i'm interseted in the value of "duration_as_string": "0d 0h 12m"

however the script should support multiplie creds from json file:
so the script will lookup the ticket in first creds if found return the "duration_as_string": "0d 0h 12m" if not then search using the other creds.