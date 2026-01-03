from django.http import JsonResponse


class ApiResponse:
    def __init__(self, status: int, message: str = None, data: dict = None, error_traceback=None,
                 http_status=None, data_as_list: bool = False, headers: dict = None):
        self.response = dict()

        self.message = message
        self.status = status
        self.error_traceback = error_traceback
        self.http_status = http_status
        self.headers = headers

        if error_traceback:
            self.error_traceback = error_traceback.replace("\n", ",")
        if data:
            self.data = data
        elif data_as_list:
            self.data = list()
        else:
            self.data = dict()

    def create_response(self):
        self.response['status'] = self.status
        self.response['message'] = self.message
        self.response['data'] = self.data
        self.response['error_traceback'] = self.error_traceback

        if self.http_status:
            return JsonResponse(self.response, status=self.http_status)
        else:
            return JsonResponse(self.response)